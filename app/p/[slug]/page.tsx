import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, ChefHat, Clock, Leaf, Package } from "lucide-react";
import { getCategory, tagLabels } from "@/lib/data.ts";
import { approvedBrand, liveProduct, liveProducts } from "@/lib/catalog.ts";
import { Suspense } from "react";
import { productBreakdown, productReviews } from "@/lib/review-data.ts";
import { RatingSummary, ReviewCard } from "@/components/Reviews.tsx";
import WriteReview from "@/components/WriteReview.tsx";
import { deliveryMode } from "@/lib/delivery.ts";
import ProductArt, { tones } from "@/components/ProductArt.tsx";
import ProductThumb from "@/components/ProductThumb.tsx";
import ProductCard from "@/components/ProductCard.tsx";
import BuyBox from "@/components/BuyBox.tsx";
import { ChefAvatar, DietMark, SectionHeading, SpiceMeter, Stars } from "@/components/bits.tsx";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await liveProduct((await params).slug);
  return p ? { title: p.name, description: p.blurb } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = await liveProduct((await params).slug);
  if (!p) notFound();
  const chef = (await approvedBrand(p.chef))!;
  const products = await liveProducts();
  const cat = getCategory(p.category)!;
  const more = products.filter((x) => x.chef === chef.slug).filter((x) => x.slug !== p.slug).slice(0, 4);
  const similar = products.filter((x) => x.category === p.category && x.slug !== p.slug && x.chef !== p.chef).slice(0, 4);
  const [reviews, stats] = await Promise.all([productReviews(p.id!, { limit: 6 }), productBreakdown(p.id!)]);
  const t = tones[p.tone];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.blurb,
    brand: { "@type": "Brand", name: chef.kitchen },
    ...(stats.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: stats.avg, reviewCount: stats.count } } : {}),
    offers: p.variants.map((v) => ({ "@type": "Offer", priceCurrency: "INR", price: v.price, name: v.label, availability: "https://schema.org/InStock" })),
  };

  return (
    <div className="container-page pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
        <Link href={`/c/${cat.slug}`} className="hover:text-ink">{cat.name}</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-44 lg:self-start">
          <div className="overflow-hidden rounded-[24px] shadow-[0_40px_80px_-50px_rgba(60,20,10,.6)]">
            <div className="aspect-square"><ProductThumb p={p} /></div>
          </div>
          {!p.image && <div className="mt-3 grid grid-cols-4 gap-3" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`aspect-square overflow-hidden rounded-xl ${i === 0 ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "opacity-80"}`} style={{ background: t.bg }}>
                <div className="h-full w-full" style={{ transform: `scale(${1 + i * 0.35}) translateY(${i * 6}%)` }}><ProductArt {...p} slug={`${p.slug}-t${i}`} /></div>
              </div>
            ))}
          </div>}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <DietMark diet={p.diet} />
            <span className="text-muted">{cat.name} · {p.region}</span>
          </div>
          <h1 className="mt-3 text-4xl leading-[1.05] font-medium md:text-5xl">{p.name}</h1>
          <Link href={`/chef/${chef.slug}`} className="mt-2 inline-flex items-center gap-1.5 text-lg text-ink-soft hover:text-chilli">
            <span className="text-muted">by</span> <span className="font-display font-medium italic">{chef.kitchen}</span>
            {chef.verified && <BadgeCheck className="h-4 w-4 text-leaf" aria-label="Verified kitchen" />}
          </Link>
          {p.localName && <p className="mt-1 text-muted">{p.localName}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#reviews"><Stars rating={stats.avg} reviews={stats.count} size="md" /></a>
            <SpiceMeter level={p.spice} showLabel />
          </div>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">{p.blurb}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {p.tags.map((tag) => <span key={tag} className="rounded-full bg-leaf-soft px-3 py-1 text-[13px] font-medium text-leaf">{tagLabels[tag] ?? tag}</span>)}
          </div>

          <div className="my-8 rule-dotted" />
          <BuyBox p={p} />

          <Link href={`/chef/${chef.slug}`} className="mt-8 flex items-center gap-4 rounded-2xl bg-cream p-5 hover:bg-clay/60">
            <ChefAvatar initials={chef.initials} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Cooked by</p>
              <p className="flex items-center gap-1.5 text-lg font-semibold">{chef.kitchen}{chef.verified && <BadgeCheck className="h-4 w-4 text-leaf" />}</p>
              <p className="text-sm text-muted">{chef.name} · {chef.city} · selling since {chef.since}</p>
            </div>
            <span className="hidden text-sm font-semibold text-chilli sm:block">Visit kitchen →</span>
          </Link>

          <dl className="mt-8 grid grid-cols-2 gap-4 text-sm">
            {[
              [Clock, "Shelf life", p.shelfLife],
              [ChefHat, "Preparation", p.madeToOrder ? "Cooked after you order" : "Ready batch, packed fresh"],
              [Package, "Delivery", deliveryMode(p) === "local" ? `Same-day rider, within ${chef.city}` : `Courier from ${chef.city}`],
              [Leaf, "FSSAI", chef.verified ? "Registered · on label" : "Registration in review"],
            ].map(([Icon, k, val]) => {
              const I = Icon as typeof Clock;
              return (
                <div key={k as string} className="flex gap-3 rounded-xl border border-clay bg-white p-3.5">
                  <I className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />
                  <div><dt className="text-muted">{k as string}</dt><dd className="font-medium">{val as string}</dd></div>
                </div>
              );
            })}
          </dl>

          <div className="mt-8 divide-y divide-clay border-y border-clay">
            {[["Ingredients", p.ingredients], ["Storage & use", p.storage], ["About the kitchen", chef.story]].map(([h, body], i) => (
              <details key={h} open={i === 0} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{h}<span className="text-xl leading-none text-muted transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-3 leading-relaxed text-ink-soft">{body}</p>
              </details>
            ))}
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-20 scroll-mt-40">
        <SectionHeading eyebrow="From people who ordered" title="Ratings & reviews"
          action={stats.count > 0 ? <Link href={`/p/${p.slug}/reviews`} className="text-sm font-semibold text-chilli hover:underline">See all {stats.count} reviews →</Link> : undefined} />
        <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <RatingSummary stats={stats} href={(s) => `/p/${p.slug}/reviews${s ? `?stars=${s}` : ""}`} />
            <div id="write-review" className="scroll-mt-40">
              <Suspense fallback={null}><WriteReview productId={p.id!} slug={p.slug} /></Suspense>
            </div>
          </div>
          {reviews.length > 0 ? (
            <div>
              <ul className="grid gap-4 md:grid-cols-2">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</ul>
              {stats.count > reviews.length && (
                <Link href={`/p/${p.slug}/reviews`} className="mt-6 inline-flex h-11 items-center rounded-full border border-ink px-5 font-semibold hover:bg-ink hover:text-paper">See all {stats.count} reviews</Link>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-clay p-10 text-center text-muted">No reviews yet.</div>
          )}
        </div>
      </section>

      {more.length > 0 && (
        <section className="mt-20">
          <SectionHeading eyebrow={`More from ${chef.name.split(" ")[0]}`} title={`Also from ${chef.kitchen}`} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{more.map((x) => <ProductCard key={x.slug} p={x} />)}</div>
        </section>
      )}
      {similar.length > 0 && (
        <section className="mt-20">
          <SectionHeading eyebrow="You might also like" title={`Other ${cat.name.toLowerCase()} from home kitchens`} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{similar.map((x) => <ProductCard key={x.slug} p={x} />)}</div>
        </section>
      )}
    </div>
  );
}
