import { MessageSquareText, PackageCheck } from "lucide-react";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";
import { q } from "@/lib/db.ts";
import { inr } from "@/lib/format.ts";

export const metadata = { title: "Orders" };

type OrderRow = {
  id: number; order_code: string; customer_name: string; phone: string; address: string; payment_method: string; items: string;
  subtotal: number; kitchen_discount: number; intl_packing: number; packing_fee: number; delivery_fee: number; coupon_discount: number;
  total: number; instructions: string | null; status: string; created_at: string;
};
type Item = { name: string; label: string; price: number; qty: number };

const PAY: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking", cod: "Cash on delivery" };

export default async function BrandOrders() {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  const orders = await q<OrderRow>("SELECT * FROM orders WHERE brand_id = ? ORDER BY created_at DESC, id DESC LIMIT 200", [b.id]);

  return (
    <div>
      <h1 className="text-3xl">Orders</h1>
      <p className="mt-1 mb-8 text-muted">{orders.length ? `${orders.length} most recent orders. Read special instructions before you start cooking.` : "New orders will show up here."}</p>
      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-clay py-16 text-center text-muted">No orders yet.</div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => {
            const items = (() => { try { return JSON.parse(o.items) as Item[]; } catch { return []; } })();
            return (
              <li key={o.id} className="overflow-hidden rounded-2xl border border-clay bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clay bg-cream/50 px-5 py-3 text-sm">
                  <span><b>#{o.order_code}</b> <span className="text-muted">· {new Date(o.created_at.replace(" ", "T")).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span></span>
                  <span className="rounded-full bg-turmeric-soft px-2.5 py-0.5 text-xs font-semibold capitalize">{o.status}</span>
                </div>
                <div className="grid gap-5 p-5 md:grid-cols-[1fr_260px]">
                  <div>
                    <ul className="space-y-1 text-[15px]">
                      {items.map((i, k) => <li key={k}><b>{i.qty} ×</b> {i.name} <span className="text-muted">({i.label})</span></li>)}
                    </ul>
                    {o.intl_packing ? (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-chilli/10 px-3 py-1.5 text-sm font-semibold text-chilli"><PackageCheck className="h-4 w-4" /> International packing for all items</p>
                    ) : null}
                    {o.instructions && (
                      <div className="mt-3 rounded-xl border-l-4 border-turmeric bg-turmeric-soft/60 px-4 py-3 text-sm">
                        <p className="flex items-center gap-1.5 font-semibold"><MessageSquareText className="h-4 w-4" /> Special instructions</p>
                        <p className="mt-1 whitespace-pre-line">{o.instructions}</p>
                      </div>
                    )}
                    <p className="mt-3 text-sm text-ink-soft"><b>{o.customer_name}</b> · {o.phone}<br />{o.address}</p>
                  </div>
                  <dl className="space-y-1 text-sm md:border-l md:border-clay md:pl-5">
                    <Row k="Items" v={inr(o.subtotal)} />
                    {o.kitchen_discount > 0 && <Row k="Your offer" v={`−${inr(o.kitchen_discount)}`} />}
                    {o.packing_fee > 0 && <Row k="Intl. packing" v={inr(o.packing_fee)} />}
                    <Row k="Delivery" v={o.delivery_fee ? inr(o.delivery_fee) : "Free"} />
                    {o.coupon_discount > 0 && <Row k="Annamayi coupon" v={`−${inr(o.coupon_discount)}`} />}
                    <div className="flex justify-between border-t border-clay pt-2 font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
                    <p className="pt-1 text-xs text-muted">{PAY[o.payment_method] ?? o.payment_method}</p>
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>;
}
