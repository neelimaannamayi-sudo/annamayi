import Link from "next/link";
import { allReviews, reviewCounts } from "@/lib/review-data.ts";
import { removeDefaultReviews, setReviewStatus } from "@/lib/review-actions.ts";
import { reviewDate } from "@/components/Reviews.tsx";
import { Stars } from "@/components/bits.tsx";

export const metadata = { title: "Reviews" };

const FILTERS = [["all", "All"], ["customer", "By customers"], ["default", "Default reviews"], ["hidden", "Hidden"]] as const;

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const f = (await searchParams).filter;
  const filter = FILTERS.some(([k]) => k === f) ? (f as (typeof FILTERS)[number][0]) : "all";
  const [reviews, c] = await Promise.all([allReviews({ filter }), reviewCounts()]);
  return (
    <div>
      <h1 className="text-3xl">Reviews</h1>
      <p className="mt-1 text-muted">{Number(c.customer)} by customers · {Number(c.sample)} default · {Number(c.hidden)} hidden. Hidden reviews don&rsquo;t count towards ratings.</p>
      <div className="mt-6 mb-6 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={k === "all" ? "/admin/reviews" : `/admin/reviews?filter=${k}`} className={`rounded-full border px-3 py-1.5 text-sm ${filter === k ? "border-ink bg-ink text-paper" : "border-clay bg-white hover:border-ink"}`}>{l}</Link>
        ))}
      </div>
      <ul className="space-y-3">
        {reviews.map((r) => (
          <li key={r.id} className={`rounded-2xl border border-clay bg-white p-4 ${r.status === "hidden" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Stars rating={r.rating} />
                {r.product && <Link href={`/p/${r.product.slug}`} className="font-semibold hover:text-chilli">{r.product.name}</Link>}
                <span className="text-muted">· {r.product?.kitchen} · {r.name} · {reviewDate(r.createdAt)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.sample ? "bg-clay text-ink-soft" : "bg-leaf-soft text-leaf"}`}>{r.sample ? "Default" : "Customer"}</span>
                {r.status === "hidden" && <span className="rounded-full bg-chilli/10 px-2 py-0.5 text-xs font-semibold text-chilli">Hidden</span>}
              </div>
              <form action={setReviewStatus}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="status" value={r.status === "hidden" ? "published" : "hidden"} />
                <button className="rounded-full border border-clay px-3 py-1 text-sm font-semibold hover:border-ink">{r.status === "hidden" ? "Show" : "Hide"}</button>
              </form>
            </div>
            {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
            <p className="mt-1 text-sm whitespace-pre-line text-ink-soft">{r.body}</p>
          </li>
        ))}
        {reviews.length === 0 && <li className="rounded-2xl border border-dashed border-clay p-10 text-center text-muted">Nothing here.</li>}
      </ul>

      {Number(c.sample) > 0 && (
        <details className="mt-10 rounded-2xl border border-chilli/30 p-5">
          <summary className="cursor-pointer font-semibold">Remove all default reviews</summary>
          <p className="mt-2 text-sm text-ink-soft">Deletes the {Number(c.sample)} default reviews so only real customer reviews remain, and recalculates every rating. This can&rsquo;t be undone from the site.</p>
          <form action={removeDefaultReviews} className="mt-3 flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" value="yes" required /> I understand</label>
            <button className="rounded-full bg-chilli px-4 py-2 text-sm font-semibold text-white">Remove default reviews</button>
          </form>
        </details>
      )}
    </div>
  );
}
