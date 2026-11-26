import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategory } from "@/lib/data.ts";
import { liveProducts } from "@/lib/catalog.ts";
import Catalog from "@/components/Catalog.tsx";
import { tones } from "@/components/ProductArt.tsx";

type Props = { params: Promise<{ slug: string }> };


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategory((await params).slug);
  return c ? { title: `${c.name}, home-made`, description: `${c.note}. Home-made ${c.name.toLowerCase()} from verified home kitchens across India.` } : {};
}

export default async function CategoryPage({ params }: Props) {
  const c = getCategory((await params).slug);
  if (!c) notFound();
  const all = await liveProducts();
  const items = all.filter((p) => p.category === c.slug);
  const allKitchens = new Set(all.map((p) => p.chef)).size;
  const kitchens = new Set(items.map((p) => p.chef)).size;
  const t = tones[c.tone];
  return (
    <>
      <section className="relative overflow-hidden" style={{ background: t.bg, color: t.label }}>
        <svg className="absolute inset-0 h-full w-full opacity-[.12]" aria-hidden><defs><pattern id="cat-p" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="5" cy="5" r="2" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#cat-p)" /></svg>
        <div className="container-page relative py-14 md:py-20">
          <p className="text-xs font-semibold tracking-[0.14em] uppercase opacity-80">{c.note}</p>
          <h1 className="mt-3 text-5xl font-medium md:text-6xl">{c.name}</h1>
          <p className="mt-3 text-lg opacity-85">{items.length} recipes from {kitchens} of our {allKitchens} home kitchens</p>
        </div>
      </section>
      <div className="container-page pt-10"><Suspense><Catalog lockedCategory={c.slug} products={items} /></Suspense></div>
    </>
  );
}
