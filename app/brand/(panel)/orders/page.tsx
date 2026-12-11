import Link from "next/link";
import { MessageSquareText, PackageCheck, Search, Truck } from "lucide-react";
import OrderActions from "@/components/OrderActions.tsx";
import { dtdcCanBook, dtdcCanTrack, dtdcTrackUrl } from "@/lib/shipping/dtdc.ts";
import { ORDER_FILTERS, STATUS_LABEL, STATUS_STYLE, TODAY_SQL, asFilter, orderWhere, type OrderFilter } from "@/lib/order-filters.ts";
import { pickupProblem, refreshStale, trackingEvents } from "@/lib/shipping/shipments.ts";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";
import { q } from "@/lib/db.ts";
import { inr } from "@/lib/format.ts";

export const metadata = { title: "Orders" };

type OrderRow = {
  id: number; order_code: string; customer_name: string; phone: string; address: string; payment_method: string; items: string;
  subtotal: number; kitchen_discount: number; intl_packing: number; packing_fee: number; delivery_fee: number; coupon_discount: number;
  total: number; instructions: string | null; status: string; created_at: string;
  awb: string | null; courier: string | null; tracking_status: string | null; tracking_events: string | null; tracked_at: string | null; weight_kg: string | null;
  dispatched_at: string | null; delivered_at: string | null;
};
type Item = { name: string; label: string; price: number; qty: number };

const PAY: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking", cod: "Cash on delivery" };

const when = (d: string | null) => (d ? new Date(d.replace(" ", "T")).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export default async function BrandOrders({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  const sp = await searchParams;
  const filter = asFilter(sp.f);
  const search = String(sp.q ?? "").trim().slice(0, 60);
  const w = orderWhere(filter, search);
  const sql = `SELECT * FROM orders WHERE brand_id = ? AND ${w.sql} ORDER BY created_at DESC, id DESC LIMIT 200`;
  let orders = await q<OrderRow>(sql, [b.id, ...w.params]);
  // Keep DTDC tracking fresh without a cron job: refresh parcels whose status is over two hours old.
  if (await refreshStale(orders).catch(() => false)) orders = await q<OrderRow>(sql, [b.id, ...w.params]);
  const [counts] = await q<Record<OrderFilter, number>>(
    `SELECT COUNT(*) AS \`all\`, COALESCE(SUM(${TODAY_SQL}), 0) AS today,
            COALESCE(SUM(status = 'new'), 0) AS new, COALESCE(SUM(status = 'accepted'), 0) AS accepted, COALESCE(SUM(status = 'dispatched'), 0) AS shipped,
            COALESCE(SUM(status = 'delivered'), 0) AS delivered, COALESCE(SUM(status = 'cancelled'), 0) AS cancelled
       FROM orders WHERE brand_id = ?`,
    [b.id],
  );
  const canBook = dtdcCanBook(), canTrack = dtdcCanTrack(), problem = pickupProblem(b);
  const href = (f: OrderFilter) => {
    const p = new URLSearchParams();
    if (f !== "all") p.set("f", f);
    if (search) p.set("q", search);
    const s = p.toString();
    return s ? `/brand/orders?${s}` : "/brand/orders";
  };
  const filtered = filter !== "all" || !!search;

  return (
    <div>
      <h1 className="text-3xl">Orders</h1>
      <p className="mt-1 mb-6 text-muted">{Number(counts?.all) ? "Read special instructions before you start cooking. Packaged orders ship with DTDC: accept, pack, book the pickup (or enter the number from the DTDC slip), then track until it's delivered." : "New orders will show up here."}</p>

      <div className="mb-6 space-y-3">
        <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter orders">
          {ORDER_FILTERS.map((f) => {
            const on = f.key === filter;
            return (
              <Link key={f.key} href={href(f.key)} aria-current={on ? "page" : undefined}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-clay bg-white text-ink-soft hover:border-ink hover:text-ink"}`}>
                {f.label} <span className={on ? "opacity-70" : "text-muted"}>{Number(counts?.[f.key] ?? 0)}</span>
              </Link>
            );
          })}
        </nav>
        <form action="/brand/orders" className="flex max-w-xl gap-2">
          {filter !== "all" && <input type="hidden" name="f" value={filter} />}
          <label className="relative flex-1">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={search} placeholder="Order number, customer, phone or DTDC number" className="h-10 w-full rounded-full border border-clay bg-white pr-4 pl-10 text-sm" />
          </label>
          <button className="h-10 rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-ink-soft">Search</button>
          {search && <Link href={filter === "all" ? "/brand/orders" : `/brand/orders?f=${filter}`} className="flex h-10 items-center px-2 text-sm text-muted hover:text-ink">Clear</Link>}
        </form>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-clay py-16 text-center text-muted">{filtered ? "No orders match. Try another filter or search." : "No orders yet."}</div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => {
            const items = (() => { try { return JSON.parse(o.items) as Item[]; } catch { return []; } })();
            return (
              <li key={o.id} className="overflow-hidden rounded-2xl border border-clay bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clay bg-cream/50 px-5 py-3 text-sm">
                  <span><b>#{o.order_code}</b> <span className="text-muted">· {when(o.created_at)}</span></span>
                  <span className="flex flex-wrap items-center gap-2">
                    {o.status === "dispatched" && o.dispatched_at && <span className="text-xs text-muted">Shipped {when(o.dispatched_at)}</span>}
                    {o.status === "delivered" && o.delivered_at && <span className="text-xs text-muted">Delivered {when(o.delivered_at)}</span>}
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status] ?? "bg-cream"}`}>{STATUS_LABEL[o.status] ?? o.status}</span>
                  </span>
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
                    {o.awb && (
                      <div className="mt-3 rounded-xl bg-cream px-4 py-3 text-sm">
                        <p className="flex flex-wrap items-center gap-x-2 font-semibold"><Truck className="h-4 w-4 text-chilli" /> DTDC · AWB {o.awb}
                          <a href={dtdcTrackUrl(o.awb)} target="_blank" rel="noopener" className="font-normal text-chilli underline">track on dtdc.in</a></p>
                        {o.tracking_status && <p className="mt-1 text-ink-soft">{o.tracking_status}{o.tracked_at && <span className="text-muted"> · checked {when(o.tracked_at)}</span>}</p>}
                        {(() => { const ev = trackingEvents(o.tracking_events).slice(-3).reverse(); return ev.length ? (
                          <ul className="mt-2 space-y-0.5 text-xs text-muted">{ev.map((e, k) => <li key={k}>{e.at} · {e.action}{e.place ? `, ${e.place}` : ""}</li>)}</ul>
                        ) : null; })()}
                      </div>
                    )}
                  </div>
                  <dl className="space-y-1 text-sm md:border-l md:border-clay md:pl-5">
                    <Row k="Items" v={inr(o.subtotal)} />
                    {o.kitchen_discount > 0 && <Row k="Your offer" v={`−${inr(o.kitchen_discount)}`} />}
                    {o.packing_fee > 0 && <Row k="Intl. packing" v={inr(o.packing_fee)} />}
                    <Row k="Delivery" v={o.delivery_fee ? inr(o.delivery_fee) : "Free"} />
                    {o.coupon_discount > 0 && <Row k="Annamayi coupon" v={`−${inr(o.coupon_discount)}`} />}
                    <div className="flex justify-between border-t border-clay pt-2 font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
                    <p className="pt-1 text-xs text-muted">{PAY[o.payment_method] ?? o.payment_method}{o.weight_kg ? ` · parcel about ${Number(o.weight_kg)} kg` : ""}</p>
                  </dl>
                </div>
                <OrderActions id={o.id} status={o.status} awb={o.awb} courier={o.courier} canBook={canBook} canTrack={canTrack} pickupProblem={problem} trackUrl={o.awb ? dtdcTrackUrl(o.awb) : null} />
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
