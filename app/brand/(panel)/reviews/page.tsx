import Link from "next/link";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";
import { brandReviews } from "@/lib/review-data.ts";
import { breakdown } from "@/lib/reviews.ts";
import { RatingSummary, reviewDate } from "@/components/Reviews.tsx";
import { Stars } from "@/components/bits.tsx";

export const metadata = { title: "Reviews" };

export default async function BrandReviews() {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  const reviews = await brandReviews(b.id);
  const live = reviews.filter((r) => r.status === "published");
  const counts: Record<number, number> = {};
  for (const r of live) counts[r.rating] = (counts[r.rating] ?? 0) + 1;
  return (
    <div>
      <h1 className="text-3xl">Reviews</h1>
      <p className="mt-1 mb-8 text-muted">What customers say about your food. Reviews can only be written by customers who ordered.</p>
      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <RatingSummary stats={breakdown(counts)} />
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className={`rounded-2xl border border-clay bg-white p-4 ${r.status === "hidden" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Stars rating={r.rating} />
                {r.product && <Link href={`/p/${r.product.slug}`} className="font-semibold hover:text-chilli">{r.product.name}</Link>}
                <span className="text-muted">· {r.name} · {reviewDate(r.createdAt)}</span>
                {r.sample && <span className="rounded-full bg-clay px-2 py-0.5 text-xs font-semibold text-ink-soft">Default</span>}
                {r.status === "hidden" && <span className="rounded-full bg-chilli/10 px-2 py-0.5 text-xs font-semibold text-chilli">Hidden by Annamayi</span>}
              </div>
              {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
              <p className="mt-1 text-sm whitespace-pre-line text-ink-soft">{r.body}</p>
            </li>
          ))}
          {reviews.length === 0 && <li className="rounded-2xl border border-dashed border-clay p-10 text-center text-muted">No reviews yet.</li>}
        </ul>
      </div>
    </div>
  );
}
