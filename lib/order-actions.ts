"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exec, one, tx } from "./db.ts";
import { requireRole } from "./auth/session.ts";
import { brandForUser } from "./catalog.ts";
import { dtdcTrackerOrNull } from "./shipping/index.ts";
import { cleanConsignment, type TrackResult } from "./shipping/tracking.ts";

/* Kitchen actions on its own orders: accept, cancel, mark shipped with a DTDC number, delivered or not, live DTDC status. */

type Done = { ok: true } | { ok: false; error: string };
type OrderRow = { id: number; status: string; items: string; tracking_no: string | null };

async function myOrder(id: number): Promise<OrderRow | null> {
  const u = await requireRole("brand");
  const b = await brandForUser(u.id);
  if (!b) redirect("/brand/register");
  if (!Number.isInteger(id) || id <= 0) return null;
  return one<OrderRow>("SELECT id, status, items, tracking_no FROM orders WHERE id = ? AND brand_id = ?", [id, b.id]);
}

const refresh = () => revalidatePath("/brand/orders");

/** Changes status only if the order is still in one of `from`, so two clicks or two tabs can't clash. */
async function move(id: number, from: string[], sql: string, params: unknown[] = []): Promise<Done> {
  const o = await myOrder(id);
  if (!o) return { ok: false, error: "Order not found." };
  if (!from.includes(o.status)) return { ok: false, error: "This order has changed. Refresh the page." };
  const r = await exec(`UPDATE orders SET ${sql} WHERE id = ? AND status IN (?)`, [...params, id, from]);
  refresh();
  return r.affectedRows ? { ok: true } : { ok: false, error: "This order has changed. Refresh the page." };
}

export async function acceptOrder(id: number): Promise<Done> {
  return move(id, ["new"], "status = 'accepted'");
}

/** Cancels an order that hasn't shipped, and puts any counted stock back. */
export async function cancelOrder(id: number): Promise<Done> {
  const o = await myOrder(id);
  if (!o) return { ok: false, error: "Order not found." };
  if (!["new", "accepted"].includes(o.status)) return { ok: false, error: "Only orders that haven't shipped can be cancelled." };
  const items = (() => { try { return JSON.parse(o.items) as { variantId?: string | number; qty?: number }[]; } catch { return []; } })();
  const ok = await tx(async (t) => {
    const r = await t.exec("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status IN ('new','accepted')", [id]);
    if (!r.affectedRows) return false;
    for (const i of items) {
      const vid = Number(i.variantId), qty = Math.floor(Number(i.qty));
      if (vid > 0 && qty > 0) await t.exec("UPDATE product_variants SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL", [qty, vid]);
    }
    return true;
  });
  refresh();
  revalidatePath("/", "layout");
  return ok ? { ok: true } : { ok: false, error: "This order has changed. Refresh the page." };
}

/** Marks an order shipped by DTDC with its consignment number. Also used to correct the number later. */
export async function markShipped(id: number, consignment: string): Promise<Done> {
  const cn = cleanConsignment(consignment);
  if (!cn) return { ok: false, error: "Enter the DTDC consignment number from the booking slip (letters and digits, 6 to 20 long)." };
  return move(
    id, ["new", "accepted", "dispatched"],
    // MySQL applies SET left to right: clear the saved DTDC status only if the number changed, before overwriting it.
    "tracking_status = IF(tracking_no <=> ?, tracking_status, NULL), tracking_checked_at = IF(tracking_no <=> ?, tracking_checked_at, NULL), " +
      "status = 'dispatched', courier = 'DTDC', tracking_no = ?, shipped_at = COALESCE(shipped_at, NOW())",
    [cn, cn, cn],
  );
}

/** Delivered (true) or, to undo a mistake, back to shipped and not delivered (false). */
export async function setDelivered(id: number, delivered: boolean): Promise<Done> {
  return delivered
    ? move(id, ["dispatched"], "status = 'delivered', delivered_at = NOW()")
    : move(id, ["delivered"], "status = 'dispatched', delivered_at = NULL");
}

export type TrackAnswer = TrackResult | { ok: false; error: string; noApi: true };

/** Asks DTDC for the live status, saves it on the order, and marks the order delivered when DTDC says so. */
export async function checkDtdc(id: number): Promise<TrackAnswer> {
  const o = await myOrder(id);
  if (!o) return { ok: false, error: "Order not found." };
  if (!o.tracking_no) return { ok: false, error: "Add the DTDC consignment number first." };
  const tracker = dtdcTrackerOrNull();
  if (!tracker) return { ok: false, noApi: true, error: "DTDC live tracking isn't set up yet. Open DTDC's tracking page instead." };
  const r = await tracker.track(o.tracking_no);
  if (r.ok) {
    await exec(
      `UPDATE orders SET tracking_status = ?, tracking_checked_at = NOW()
         ${r.delivered ? ", status = IF(status = 'dispatched', 'delivered', status), delivered_at = IF(status = 'delivered', COALESCE(delivered_at, NOW()), delivered_at)" : ""}
       WHERE id = ?`,
      [r.status.slice(0, 160), id],
    );
    refresh();
  }
  return r;
}
