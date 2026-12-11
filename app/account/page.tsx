import Link from "next/link";
import { Star, Truck } from "lucide-react";
import { refreshStale } from "@/lib/shipping/shipments.ts";
import { requireRole } from "@/lib/auth/session.ts";
import { logout } from "@/lib/auth/actions.ts";
import { customerOrders } from "@/lib/review-data.ts";
import { inr } from "@/lib/format.ts";

export const metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

export default async function Account() {
  const u = await requireRole("customer");
  let orders = await customerOrders(u.id);
  // Refresh DTDC tracking that's over an hour old.
  if (await refreshStale(orders.map((o) => ({ id: o.id, awb: o.awb, status: o.status, tracked_at: o.trackedAt })), 60).catch(() => false)) orders = await customerOrders(u.id);
  const toRate = orders.flatMap((o) => o.status === "cancelled" ? [] : o.items).filter((i) => i.slug && i.myRating == null);
  const unrated = [...new Map(toRate.map((i) => [i.slug, i])).values()];

  return (
    <div className="container-page max-w-3xl py-14">
      <p className="eyebrow">Your account</p>
      <h1 className="mt-2 text-4xl">Hello, {u.name.split(" ")[0]}</h1>
      <dl className="mt-8 divide-y divide-clay rounded-2xl border border-clay bg-white">
        <div className="flex justify-between p-4"><dt className="text-muted">Email</dt><dd>{u.email}</dd></div>
        <div className="flex justify-between p-4"><dt className="text-muted">Mobile</dt><dd>{u.phone ?? "Not added"}</dd></div>
      </dl>

      {unrated.length > 0 && (
        <section className="mt-10 rounded-2xl bg-turmeric-soft/60 p-5">
          <h2 className="font-sans text-lg font-semibold tracking-normal">Rate what you ordered</h2>
          <p className="mt-1 text-sm text-ink-soft">Your review helps other families pick, and helps the kitchen cook better.</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {unrated.slice(0, 8).map((i) => (
              <li key={i.slug}><Link href={`/p/${i.slug}#write-review`} className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3.5 py-2 text-sm font-semibold hover:border-ink">
                <Star className="h-3.5 w-3.5 text-turmeric" fill="currentColor" strokeWidth={0} /> {i.name}
              </Link></li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="mt-12 text-2xl">Your orders</h2>
      {orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-clay p-6 text-center">
          <p className="font-semibold">No orders yet</p>
          <p className="mt-1 text-sm text-muted">Orders you place while signed in show up here, and you can rate them once they arrive.</p>
          <Link href="/search" className="mt-4 inline-flex h-11 items-center rounded-full bg-chilli px-5 font-semibold text-white">Start shopping</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="overflow-hidden rounded-2xl border border-clay bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clay bg-cream/50 px-5 py-3 text-sm">
                <span><b>#{o.code}</b> <span className="text-muted">· {o.kitchen} · {new Date(o.createdAt.replace(" ", "T")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></span>
                <span className="flex items-center gap-3"><span className="rounded-full bg-turmeric-soft px-2.5 py-0.5 text-xs font-semibold capitalize">{o.status}</span><b>{inr(o.total)}</b></span>
              </div>
              {o.awb && (
                <p className="flex flex-wrap items-center gap-x-2 border-b border-clay px-5 py-2.5 text-sm">
                  <Truck className="h-4 w-4 text-chilli" /> <span>DTDC <b>{o.awb}</b>{o.tracking ? ` · ${o.tracking}` : ""}</span>
                  <a href={`https://www.dtdc.in/trace.asp?strCnno=${encodeURIComponent(o.awb)}`} target="_blank" rel="noopener" className="font-semibold text-chilli hover:underline">Track parcel</a>
                </p>
              )}
              <ul className="divide-y divide-clay">
                {o.items.map((i, k) => (
                  <li key={k} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span>{i.slug ? <Link href={`/p/${i.slug}`} className="font-medium hover:text-chilli">{i.name}</Link> : <span className="font-medium">{i.name}</span>} <span className="text-muted">· {i.label} × {i.qty}</span></span>
                    {i.slug && o.status !== "cancelled" && (
                      i.myRating != null
                        ? <Link href={`/p/${i.slug}#write-review`} className="text-muted hover:text-chilli">You rated {i.myRating} ★ · Edit</Link>
                        : <Link href={`/p/${i.slug}#write-review`} className="font-semibold text-chilli hover:underline">Rate &amp; review</Link>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <form action={logout} className="mt-8"><button className="text-sm font-semibold text-muted hover:text-chilli">Sign out</button></form>
    </div>
  );
}
