import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { liveProduct } from "@/lib/catalog.ts";
import { parseSort, parseStars, productBreakdown, productReviews } from "@/lib/review-data.ts";
import { RatingSummary, ReviewCard, SortAndFilter } from "@/components/Reviews.tsx";
import ProductThumb from "@/components/ProductThumb.tsx";
import WriteReview from "@/components/WriteReview.tsx";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ stars?: string; sort?: string; page?: string }> };
const PER_PAGE = 20;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await liveProduct((await params).slug);
  return p ? { title: `Reviews of ${p.name}` } : {};
}

export default async function ProductReviewsPage({ params, searchParams }: Props) {
  const p = await liveProduct((await params).slug);
  if (!p) notFound();
  const sp = await searchParams;
  const stars = parseStars(sp.stars), sort = parseSort(sp.sort), page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const [reviews, stats] = await Promise.all([
    productReviews(p.id!, { stars, sort, limit: PER_PAGE + 1, offset: (page - 1) * PER_PAGE }),
    productBreakdown(p.id!),
  ]);
  const more = reviews.length > PER_PAGE;
  const base = `/p/${p.slug}/reviews`;
  const pageLink = (n: number) => {
    const q = new URLSearchParams();
    if (stars) q.set("stars", String(stars));
    if (sort !== "recent") q.set("sort", sort);
    if (n > 1) q.set("page", String(n));
    return `${base}${q.size ? `?${q}` : ""}`;
  };

  return (
    <div className="container-page pt-6">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
        <Link href={`/p/${p.slug}`} className="hover:text-ink">{p.name}</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">Reviews</span>
      </nav>
      <div className="mb-10 flex items-center gap-4">
        <Link href={`/p/${p.slug}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><ProductThumb p={p} /></Link>
        <div>
          <p className="eyebrow">Ratings &amp; reviews</p>
          <h1 className="mt-1 text-3xl leading-tight md:text-4xl">{p.name}</h1>
          <p className="text-muted">by {p.brand?.kitchen}</p>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
        <div className="space-y-6 lg:sticky lg:top-44 lg:self-start">
          <RatingSummary stats={stats} active={stars} href={(s) => `${base}${s ? `?stars=${s}` : ""}`} />
          <div id="write-review"><Suspense fallback={null}><WriteReview productId={p.id!} slug={p.slug} /></Suspense></div>
        </div>
        <div>
          {stats.count > 0 && <SortAndFilter base={base} stars={stars} sort={sort} />}
          {reviews.length ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">{reviews.slice(0, PER_PAGE).map((r) => <ReviewCard key={r.id} r={r} />)}</ul>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-clay p-10 text-center text-muted">
              {stars ? `No ${stars}-star reviews yet.` : "No reviews yet."}
            </div>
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
