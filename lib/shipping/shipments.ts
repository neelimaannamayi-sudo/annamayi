/* Booking, cancelling and tracking an order's DTDC shipment. Server only. */
import { exec, one } from "../db.ts";
import { variantWeightKg } from "../delivery.ts";
import { bookShipment, cancelShipment, dtdcCanTrack, trackShipment, type Party, type TrackEvent } from "./dtdc.ts";

export type ShipOrderRow = {
  id: number; order_code: string; brand_id: number; customer_name: string; phone: string; address: string; ship_to: string | null;
  pincode: string; payment_method: string; items: string; weight_kg: number | string | null; subtotal: number; kitchen_discount: number;
  total: number; status: string; courier: string | null; awb: string | null; tracking_status: string | null; tracked_at: string | null;
};
type BrandRow = { kitchen_name: string; owner_name: string; phone: string; address_line: string | null; city: string; state: string | null; region: string; pincode: string };
type Item = { name: string; label: string; price: number; qty: number };

const items = (o: ShipOrderRow): Item[] => { try { return JSON.parse(o.items); } catch { return []; } };

/** The customer's address as DTDC wants it. Older orders (before addresses were stored in parts) are split from the text. */
function destination(o: ShipOrderRow): Party {
  try {
    const t = JSON.parse(o.ship_to ?? "");
    if (t?.line1) return { name: t.name || o.customer_name, phone: t.phone || o.phone, line1: t.line1, line2: t.line2, city: t.city, state: t.state ?? "", pincode: t.pincode || o.pincode };
  } catch { /* fall through */ }
  const parts = o.address.split(",").map((s) => s.trim()).filter((s) => s && s !== o.pincode);
  return { name: o.customer_name, phone: o.phone, line1: parts[0] ?? o.address, line2: parts.slice(1, -1).join(", "), city: parts.at(-1) ?? "", state: "", pincode: o.pincode };
}

export class ShipError extends Error {}

/** What still stops a kitchen from booking a pickup, if anything. */
export function pickupProblem(b: Pick<BrandRow, "address_line" | "state">) {
  if (!b.address_line?.trim() || !b.state?.trim()) return "Add your kitchen's pickup address and state in Profile first. DTDC collects from there.";
  return null;
}

export async function bookOrder(orderId: number, brandId: number): Promise<string> {
  const o = await one<ShipOrderRow>("SELECT * FROM orders WHERE id = ? AND brand_id = ?", [orderId, brandId]);
  if (!o) throw new ShipError("Order not found.");
  if (o.awb) return o.awb;
  if (o.status === "cancelled" || o.status === "delivered") throw new ShipError(`This order is ${o.status}.`);
  const b = (await one<BrandRow>("SELECT kitchen_name, owner_name, phone, address_line, city, state, region, pincode FROM brands WHERE id = ?", [brandId]))!;
  const problem = pickupProblem(b);
  if (problem) throw new ShipError(problem);

  const list = items(o);
  const weightKg = Number(o.weight_kg) || list.reduce((s, i) => s + variantWeightKg(i) * i.qty, 0) || 0.5;
  const awb = await bookShipment({
    reference: `${o.order_code}-${o.id}`,
    from: { name: b.kitchen_name, phone: b.phone, line1: b.address_line!, pincode: b.pincode, city: b.city, state: b.state! },
    to: destination(o),
    weightKg,
    declaredValue: Math.max(1, o.subtotal - o.kitchen_discount),
    codAmount: o.payment_method === "cod" ? o.total : 0,
    description: "Home-made food: " + list.map((i) => `${i.qty} x ${i.name} (${i.label})`).join(", "),
  });
  await exec(
    `UPDATE orders SET courier = 'dtdc', awb = ?, status = 'dispatched', dispatched_at = NOW(), tracking_status = 'Booked with DTDC, waiting for pickup', tracked_at = NOW()
      WHERE id = ? AND awb IS NULL`,
    [awb, o.id],
  );
  return awb;
}

export async function cancelOrderShipment(orderId: number, brandId: number) {
  const o = await one<ShipOrderRow>("SELECT * FROM orders WHERE id = ? AND brand_id = ?", [orderId, brandId]);
  if (!o?.awb) throw new ShipError("This order has no DTDC booking.");
  await cancelShipment(o.awb);
  await exec("UPDATE orders SET courier = NULL, awb = NULL, status = 'accepted', dispatched_at = NULL, tracking_status = NULL, tracking_events = NULL, tracked_at = NULL WHERE id = ?", [o.id]);
}

/** Fetches the latest DTDC status for an order and stores it. Marks the order delivered when DTDC says so. */
export async function refreshTracking(o: Pick<ShipOrderRow, "id" | "awb" | "status">) {
  if (!o.awb || o.status === "delivered" || o.status === "cancelled" || !dtdcCanTrack()) return null;
  const t = await trackShipment(o.awb);
  await exec(
    `UPDATE orders SET tracking_status = ?, tracking_events = ?, tracked_at = NOW()${t.delivered ? ", status = 'delivered', delivered_at = COALESCE(delivered_at, NOW())" : ""} WHERE id = ?`,
    [t.status, JSON.stringify(t.events.slice(-30)), o.id],
  );
  return t;
}

/** Refreshes orders whose tracking is older than `maxAgeMin`, quietly (used when a page with orders is opened). */
export async function refreshStale(orders: Pick<ShipOrderRow, "id" | "awb" | "status" | "tracked_at">[], maxAgeMin = 120, limit = 5) {
  if (!dtdcCanTrack()) return false;
  const stale = orders.filter((o) => o.awb && o.status === "dispatched" && (!o.tracked_at || Date.now() - new Date(String(o.tracked_at).replace(" ", "T")).getTime() > maxAgeMin * 60_000)).slice(0, limit);
  const done = await Promise.allSettled(stale.map((o) => refreshTracking(o)));
  for (const d of done) if (d.status === "rejected") console.warn("[dtdc] tracking refresh failed:", (d.reason as Error).message);
  return stale.length > 0;
}

export const trackingEvents = (json: string | null): TrackEvent[] => { try { return JSON.parse(json ?? "[]"); } catch { return []; } };
