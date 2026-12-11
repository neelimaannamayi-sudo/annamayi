"use server";
/* What a kitchen does with an order: accept, book DTDC (or type in the number from a DTDC counter slip), track, mark delivered, cancel. */

import { revalidatePath } from "next/cache";
import { exec, one, tx } from "./db.ts";
import { requireRole } from "./auth/session.ts";
import { brandForUser } from "./catalog.ts";
import { DtdcError, cleanAwb, dtdcCanTrack } from "./shipping/dtdc.ts";
import { ShipError, bookOrder, cancelOrderShipment, refreshTracking } from "./shipping/shipments.ts";

export type OrderActionState = { ok?: string; error?: string } | null;

async function mine(f: FormData) {
  const u = await requireRole("brand");
  const b = await brandForUser(u.id);
  if (!b) throw new ShipError("Kitchen not found.");
  const id = Number(f.get("id"));
  const o = id ? await one<{ id: number; status: string; awb: string | null; courier: string | null; items: string }>("SELECT id, status, awb, courier, items FROM orders WHERE id = ? AND brand_id = ?", [id, b.id]) : null;
  if (!o) throw new ShipError("Order not found.");
  return { brandId: b.id, o };
}

const done = (ok: string): OrderActionState => { revalidatePath("/brand/orders"); revalidatePath("/account"); return { ok }; };
const fail = (e: unknown): OrderActionState => {
  if (e instanceof ShipError || e instanceof DtdcError) return { error: e.message };
  if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  console.error("[orders]", e);
  return { error: (e as Error).name === "TimeoutError" ? "DTDC didn't answer in time. Please try again." : "Something went wrong. Please try again." };
};

export async function orderAction(_: OrderActionState, f: FormData): Promise<OrderActionState> {
  try {
    const { brandId, o } = await mine(f);
    switch (String(f.get("do"))) {
      case "accept":
        if (o.status !== "new") return { error: "Only new orders can be accepted." };
        await exec("UPDATE orders SET status = 'accepted' WHERE id = ?", [o.id]);
        return done("Accepted. Pack it, then book the DTDC pickup.");
      case "book": {
        if (o.status !== "accepted" && o.status !== "new") return { error: `This order is already ${o.status}.` };
        const awb = await bookOrder(o.id, brandId);
        return done(`Booked with DTDC. AWB ${awb}. Print the label and stick it on the parcel.`);
      }
      case "ship": {
        // Booked at a DTDC counter (or anywhere outside the site): the kitchen types the consignment number from the slip.
        const awb = cleanAwb(f.get("awb"));
        if (!awb) return { error: "Enter the DTDC consignment number from the booking slip (6 to 20 letters and digits)." };
        if (o.courier === "dtdc" && o.awb) return { error: "This parcel was booked through the site. Cancel the pickup first to use another number." };
        if (!["new", "accepted", "dispatched"].includes(o.status)) return { error: `This order is already ${o.status}.` };
        const same = o.awb === awb;
        await exec(
          `UPDATE orders SET status = 'dispatched', courier = 'dtdc-slip', awb = ?, dispatched_at = COALESCE(dispatched_at, NOW())
             ${same ? "" : ", tracking_status = NULL, tracking_events = NULL, tracked_at = NULL"} WHERE id = ?`,
          [awb, o.id],
        );
        return done(o.status === "dispatched" ? `DTDC number changed to ${awb}.` : `Marked shipped with DTDC ${awb}.`);
      }
      case "track": {
        if (!o.awb) return { error: "This order has no DTDC number yet." };
        if (!dtdcCanTrack()) return { error: "Live tracking isn't connected yet (add DTDC_TRACK_USER and DTDC_TRACK_PASSWORD). Use \"Track on DTDC\" meanwhile." };
        const t = await refreshTracking({ ...o, status: o.status === "delivered" ? "dispatched" : o.status });
        if (!t) return { error: "Couldn't check this parcel." };
        return done(t.delivered ? `DTDC: ${t.status}. Marked as delivered.` : `DTDC: ${t.status}. Not delivered yet.`);
      }
      case "delivered":
        if (o.status !== "dispatched") return { error: "Only shipped orders can be marked delivered." };
        await exec("UPDATE orders SET status = 'delivered', delivered_at = NOW() WHERE id = ?", [o.id]);
        return done("Marked as delivered.");
      case "not-delivered":
        if (o.status !== "delivered") return { error: "This order isn't marked delivered." };
        await exec("UPDATE orders SET status = 'dispatched', delivered_at = NULL WHERE id = ?", [o.id]);
        return done("Back to shipped, not delivered yet.");
      case "cancel-shipment":
        if (o.status !== "dispatched") return { error: "The parcel is no longer waiting for pickup." };
        if (o.courier !== "dtdc") return { error: "This number was typed in, not booked through the site. Cancel it at DTDC." };
        await cancelOrderShipment(o.id, brandId);
        return done("DTDC booking cancelled. The order is back to accepted.");
      case "cancel": {
        if (o.awb) return { error: "Cancel the DTDC booking first." };
        if (o.status !== "new" && o.status !== "accepted") return { error: `This order is already ${o.status}.` };
        // Put the stock back.
        const items = (() => { try { return JSON.parse(o.items) as { variantId: string; qty: number }[]; } catch { return []; } })();
        await tx(async (t) => {
          await t.exec("UPDATE orders SET status = 'cancelled' WHERE id = ?", [o.id]);
          for (const i of items) await t.exec("UPDATE product_variants SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL", [Number(i.qty) || 0, Number(i.variantId) || 0]);
        });
        return done("Order cancelled and stock put back. Let the customer know.");
      }
      default:
        return { error: "Unknown action." };
    }
  } catch (e) {
    return fail(e);
  }
}
