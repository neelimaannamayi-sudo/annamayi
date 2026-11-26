import Link from "next/link";
import { parseSort, parseStars, shopReviews } from "@/lib/review-data.ts";
import { RatingSummary, ReviewCard, SortAndFilter } from "@/components/Reviews.tsx";

export const metadata = { title: "Customer reviews & ratings" };
export const dynamic = "force-dynamic";

const PER_PAGE = 30;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ stars?: string; sort?: string; page?: string }> }) {
  const sp = await searchParams;
  const stars = parseStars(sp.stars), sort = parseSort(sp.sort), page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const { reviews, stats } = await shopReviews({ stars, sort, limit: PER_PAGE + 1, offset: (page - 1) * PER_PAGE });
  const more = reviews.length > PER_PAGE;
  const pageLink = (n: number) => {
    const q = new URLSearchParams();
    if (stars) q.set("stars", String(stars));
    if (sort !== "recent") q.set("sort", sort);
    if (n > 1) q.set("page", String(n));
    return `/reviews${q.size ? `?${q}` : ""}`;
  };

  return (
    <div className="container-page pt-10">
      <p className="eyebrow">From people who ordered</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Reviews &amp; ratings</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">What customers say about the food from our home kitchens. Only customers who ordered a product can review it.</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[320px_1fr]">
        <div className="lg:sticky lg:top-44 lg:self-start"><RatingSummary stats={stats} active={stars} href={(s) => `/reviews${s ? `?stars=${s}` : ""}`} /></div>
        <div>
          <SortAndFilter base="/reviews" stars={stars} sort={sort} />
          {reviews.length ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">{reviews.slice(0, PER_PAGE).map((r) => <ReviewCard key={r.id} r={r} showProduct />)}</ul>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-clay p-10 text-center text-muted">No reviews here yet.</div>
          )}
          {(page > 1 || more) && (
            <div className="mt-8 flex gap-3">
              {page > 1 && <Link href={pageLink(page - 1)} className="inline-flex h-11 items-center rounded-full border border-clay px-5 font-semibold hover:border-ink">← Newer</Link>}
              {more && <Link href={pageLink(page + 1)} className="inline-flex h-11 items-center rounded-full border border-clay px-5 font-semibold hover:border-ink">More reviews →</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
