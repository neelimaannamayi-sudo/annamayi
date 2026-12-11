import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getCategory, liveCategories } from "@/lib/data.ts";
import { liveProducts } from "@/lib/catalog.ts";
import Catalog from "@/components/Catalog.tsx";
import { tones } from "@/components/ProductArt.tsx";
import { CategoryBanner } from "@/components/art/Scenes.tsx";

type Props = { params: Promise<{ slug: string }> };


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategory((await params).slug);
  if (!c) return {};
  if (!c.live) return { title: `${c.name} · coming soon`, robots: { index: false } };
  return { title: `${c.name}, home-made`, description: `${c.note}. Home-made ${c.name.toLowerCase()} from verified kitchens on Annamayi, delivered across India.` };
}

export default async function CategoryPage({ params }: Props) {
  const c = getCategory((await params).slug);
  if (!c) notFound();
  if (!c.live) return <ComingSoon name={c.name} slug={c.slug} />;
  const all = await liveProducts();
  const items = all.filter((p) => p.category === c.slug);
  const kitchens = new Set(items.map((p) => p.chef)).size;
  const t = tones[c.tone];
  return (
    <>
      <section className="relative overflow-hidden text-white" style={{ background: t.deep }}>
        <CategoryBanner slug={c.slug} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2a1406]/85 via-[#2a1406]/45 to-transparent" />
        <div className="container-page relative py-16 md:py-28">
          <p className="text-xs font-semibold tracking-[0.14em] uppercase opacity-80">{c.note}</p>
          <h1 className="mt-3 text-5xl font-medium drop-shadow md:text-6xl">{c.name}</h1>
          <p className="mt-3 text-lg opacity-85">{items.length} to choose from{kitchens > 1 ? `, from ${kitchens} kitchens` : ""}</p>
        </div>
      </section>
      <div className="container-page pt-10"><Suspense><Catalog lockedCategory={c.slug} products={items} /></Suspense></div>
    </>
  );
}

function ComingSoon({ name, slug }: { name: string; slug: string }) {
  return (
    <section className="relative overflow-hidden text-white" style={{ background: "#3a2414" }}>
      <CategoryBanner slug={slug} className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2a1406]/90 via-[#2a1406]/60 to-transparent" />
      <div className="container-page relative py-20 md:py-28">
        <p className="text-xs font-semibold tracking-[0.14em] text-turmeric uppercase">Coming soon</p>
        <h1 className="mt-3 text-5xl font-medium md:text-6xl">{name}</h1>
        <p className="mt-4 max-w-xl text-lg text-white/85">We&rsquo;re getting this shelf ready. Home kitchens are registering now, and {name.toLowerCase()} will open here soon.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {liveCategories.map((c, i) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className={`inline-flex h-12 items-center rounded-full px-6 font-semibold ${i === 0 ? "bg-chilli text-white hover:bg-chilli-deep" : "bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20"}`}>Shop {c.name.toLowerCase()}</Link>
          ))}
          <Link href="/become-a-chef" className="inline-flex h-12 items-center rounded-full px-6 font-semibold text-turmeric underline-offset-4 hover:underline">Sell {name.toLowerCase()} on Annamayi →</Link>
        </div>
      </div>
    </section>
  );
}
