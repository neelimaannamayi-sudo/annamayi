import { q } from "../db.ts";
import type { OrderLookup } from "./tools.ts";

type Row = {
  order_code: string; status: string; created_at: string; total: number; delivery_fee: number; payment_method: string;
  items: string; kitchen: string; phone: string; customer_id: number | null; awb: string | null; tracking_status: string | null;
};

const STATUS: Record<string, string> = {
  new: "Order placed, waiting for the kitchen to accept",
  accepted: "Accepted, the kitchen is preparing it",
  dispatched: "Shipped with DTDC, on its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const shape = (rows: Row[]) => {
  const byCode = new Map<string, Row[]>();
  for (const r of rows) byCode.set(r.order_code, [...(byCode.get(r.order_code) ?? []), r]);
  return [...byCode.entries()].map(([code, parts]) => ({
    order_code: code,
    placed_on: String(parts[0].created_at).slice(0, 16),
    payment: parts[0].payment_method,
    total: parts.reduce((s, p) => s + p.total, 0),
    parcels: parts.map((p) => {
      let items: { name?: string; label?: string; qty?: number }[] = [];
      try { items = JSON.parse(p.items); } catch {}
      return { kitchen: p.kitchen, status: STATUS[p.status] ?? p.status, ...(p.awb ? { courier: "DTDC", awb: p.awb, latest_tracking: p.tracking_status ?? undefined, track_url: `https://www.dtdc.in/trace.asp?strCnno=${p.awb}` } : {}), items: items.map((i) => `${i.qty} × ${i.name} (${i.label})`) };
    }),
  }));
};

const SELECT = `SELECT o.order_code, o.status, o.created_at, o.total, o.delivery_fee, o.payment_method, o.items, o.phone, o.customer_id, o.awb, o.tracking_status,
                       b.kitchen_name AS kitchen
                  FROM orders o JOIN brands b ON b.id = o.brand_id`;

/**
 * An order by code needs the checkout phone number (or belonging to the signed-in customer),
 * so the assistant can't be used to read other people's orders.
 */
export const lookupOrders: OrderLookup = async ({ orderCode, phone, customerId }) => {
  if (orderCode) {
    const rows = await q<Row>(`${SELECT} WHERE o.order_code = ? ORDER BY o.id`, [orderCode]);
    const mine = rows.filter((r) => (phone && r.phone.replace(/\D/g, "").slice(-10) === phone) || (customerId && r.customer_id === customerId));
    if (!mine.length) return { found: false, message: "No order matches that code and phone number. Check both, or sign in to see your orders." };
    return { found: true, orders: shape(mine) };
  }
  if (!customerId) return { found: false, message: "Need an order code and phone number." };
  const rows = await q<Row>(
    `${SELECT} WHERE o.customer_id = ? AND o.order_code IN (
       SELECT order_code FROM (SELECT DISTINCT order_code, MAX(id) AS m FROM orders WHERE customer_id = ? GROUP BY order_code ORDER BY m DESC LIMIT 5) recent
     ) ORDER BY o.id DESC`,
    [customerId, customerId],
  );
  return rows.length ? { found: true, orders: shape(rows) } : { found: false, message: "This account has no orders yet." };
};
