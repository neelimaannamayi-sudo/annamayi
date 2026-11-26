import Link from "next/link";
import { Star } from "lucide-react";
import type { Breakdown, Review } from "@/lib/reviews.ts";
import { Stars } from "./bits.tsx";

export const reviewDate = (s: string) =>
  new Date(s.replace(" ", "T")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function ReviewCard({ r, showProduct = false }: { r: Review; showProduct?: boolean }) {
  return (
    <li className="rounded-2xl border border-clay bg-white p-5">
      <div className="flex items-center justify-between gap-3"><Stars rating={r.rating} /><span className="text-xs text-muted">{reviewDate(r.createdAt)}</span></div>
      {showProduct && r.product && (
        <p className="mt-3 text-sm"><Link href={`/p/${r.product.slug}`} className="font-semibold text-chilli hover:underline">{r.product.name}</Link> <span className="text-muted">by {r.product.kitchen}</span></p>
      )}
      {r.title && <h3 className="mt-3 font-sans text-base font-semibold tracking-normal">{r.title}</h3>}
      <p className="mt-1.5 leading-relaxed whitespace-pre-line text-ink-soft">{r.body}</p>
      <p className="mt-4 text-sm text-muted">
        <b className="font-semibold text-ink">{r.name}</b>{r.city ? `, ${r.city}` : ""}
        {!r.sample && <> · <span className="text-leaf">Verified purchase</span></>}
      </p>
    </li>
  );
}

/** Big average plus a bar per star. With `href`, each bar links to that star filter. */
export function RatingSummary({ stats, href, active }: { stats: Breakdown; href?: (stars: number | null) => string; active?: number | null }) {
  if (!stats.count) return (
    <div>
      <p className="font-display text-3xl font-medium">No ratings yet</p>
      <p className="mt-1 text-sm text-muted">Be the first to rate it after your order arrives.</p>
    </div>
  );
  return (
    <div>
      <div className="flex items-end gap-3"><span className="font-display text-6xl font-medium">{stats.avg.toFixed(1)}</span><span className="pb-2 text-muted">out of 5</span></div>
      <p className="mt-1 text-sm text-muted">{stats.count.toLocaleString("en-IN")} {stats.count === 1 ? "rating" : "ratings"}</p>
      <ul className="mt-5 space-y-1">
        {stats.stars.map((n, i) => {
          const s = 5 - i, pct = Math.round((n / stats.count) * 100);
          const row = (
            <>
              <span className="flex w-8 items-center gap-0.5">{s}<Star className="h-3 w-3" fill="currentColor" strokeWidth={0} /></span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-clay"><span className="block h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} /></span>
              <span className="w-9 text-right text-muted">{pct}%</span>
            </>
          );
          return (
            <li key={s}>
              {href && n > 0
                ? <Link href={href(active === s ? null : s)} className={`flex items-center gap-3 rounded-lg px-2 py-1 text-sm hover:bg-cream ${active === s ? "bg-cream ring-1 ring-clay" : ""}`} aria-label={`Show ${s}-star reviews`}>{row}</Link>
                : <div className="flex items-center gap-3 px-2 py-1 text-sm">{row}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SortAndFilter({ base, stars, sort, extra = "" }: { base: string; stars: number | null; sort: string; extra?: string }) {
  const link = (s: number | null, o: string) => {
    const p = new URLSearchParams(extra);
    if (s) p.set("stars", String(s));
    if (o !== "recent") p.set("sort", o);
    const qs = p.toString();
    return `${base}${qs ? `?${qs}` : ""}`;
  };
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-paper" : "border-clay bg-white hover:border-ink"}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={link(null, sort)} className={chip(!stars)}>All stars</Link>
      {[5, 4, 3, 2, 1].map((s) => <Link key={s} href={link(s, sort)} className={chip(stars === s)}>{s} ★</Link>)}
      <span className="mx-1 h-5 w-px bg-clay" />
      {([["recent", "Newest"], ["highest", "Highest"], ["lowest", "Lowest"]] as const).map(([o, l]) => (
        <Link key={o} href={link(stars, o)} className={chip(sort === o)}>{l}</Link>
      ))}
    </div>
  );
}
