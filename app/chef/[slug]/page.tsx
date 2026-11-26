import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, MapPin, ShoppingBag, Star } from "lucide-react";
import { approvedBrand, liveProducts } from "@/lib/catalog.ts";
import ProductCard from "@/components/ProductCard.tsx";
import { tones } from "@/components/ProductArt.tsx";
import { ChefAvatar } from "@/components/bits.tsx";

type Props = { params: Promise<{ slug: string }> };


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await approvedBrand((await params).slug);
  return c ? { title: `${c.kitchen} by ${c.name}`, description: c.story } : {};
}

export default async function ChefPage({ params }: Props) {
  const c = await approvedBrand((await params).slug);
  if (!c) notFound();
  const items = (await liveProducts()).filter((p) => p.chef === c.slug);
  const tone = tones[items[0]?.tone ?? "chilli"];
  return (
    <>
      <section className="relative" style={{ background: tone.bg }}>
        <svg className="absolute inset-0 h-full w-full opacity-[.12]" aria-hidden><defs><pattern id="chef-p" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)"><path d="M6 15 q4 -8 8 0 q4 8 8 0" stroke="#fff" fill="none" strokeWidth="1.5" /></pattern></defs><rect width="100%" height="100%" fill="url(#chef-p)" /></svg>
        <div className="h-40 md:h-52" />
      </section>
      <div className="container-page">
        <div className="relative -mt-14 grid gap-10 lg:grid-cols-[1fr_340px]">
          <div>
            <ChefAvatar initials={c.initials} size={112} tone="#1f1a17" />
            <h1 className="mt-5 flex flex-wrap items-center gap-3 text-4xl font-medium md:text-5xl">{c.kitchen}{c.verified && <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft px-3 py-1 font-sans text-sm font-semibold tracking-normal text-leaf"><BadgeCheck className="h-4 w-4" /> Verified kitchen</span>}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-lg text-muted"><MapPin className="h-4 w-4" /> {c.name} · {c.city}, {c.region}</p>
            <p className="mt-6 max-w-2xl font-display text-xl leading-relaxed italic text-ink-soft">&ldquo;{c.story}&rdquo;</p>
          </div>
          <aside className="self-end rounded-2xl border border-clay bg-white p-6">
            <dl className="grid grid-cols-3 gap-4 text-center">
              <div><dd className="flex items-center justify-center gap-1 font-display text-2xl">{c.rating}<Star className="h-4 w-4 text-turmeric" fill="currentColor" strokeWidth={0} /></dd><dt className="text-xs text-muted">rating</dt></div>
              <div><dd className="font-display text-2xl">{(c.orders / 1000).toFixed(1)}k</dd><dt className="text-xs text-muted">orders</dt></div>
              <div><dd className="font-display text-2xl">{c.since}</dd><dt className="text-xs text-muted">since</dt></div>
            </dl>
            <p className="mt-5 border-t border-dashed border-clay pt-4 text-sm text-ink-soft">Known for <b className="text-ink">{c.speciality}</b>. Ships from {c.city}, usually within 1–2 days.</p>
            <button className="mt-4 h-11 w-full rounded-full border-2 border-ink font-semibold hover:bg-ink hover:text-paper">Follow kitchen</button>
          </aside>
        </div>

        <section className="mt-16">
          <h2 className="mb-8 flex items-center gap-2 text-3xl font-medium"><ShoppingBag className="h-6 w-6 text-chilli" /> In the kitchen now <span className="font-sans text-lg font-normal text-muted">({items.length})</span></h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{items.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        </section>
      </div>
    </>
  );
}
