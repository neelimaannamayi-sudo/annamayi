import Link from "next/link";
import { comingSoonCategories, liveCategories } from "@/lib/data.ts";
import { liveProducts } from "@/lib/catalog.ts";
import { CategoryTileArt, ComingSoonArt } from "@/components/art/Scenes.tsx";

export const metadata = { title: "All categories" };

export default async function Categories() {
  const products = await liveProducts();
  return (
    <div className="container-page pt-10">
      <h1 className="mb-8 text-4xl font-medium">Browse the pantry</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {liveCategories.map((c) => (
          <Link key={c.slug} href={`/c/${c.slug}`} className="overflow-hidden rounded-2xl border border-clay bg-white transition hover:shadow-lg">
            <div className="aspect-[5/3] overflow-hidden"><CategoryTileArt slug={c.slug} /></div>
            <div className="p-4"><h2 className="font-sans text-lg font-semibold tracking-normal">{c.name}</h2><p className="text-sm text-muted">{c.note} · {products.filter((p) => p.category === c.slug).length} to choose from</p></div>
          </Link>
        ))}
      </div>
      <h2 className="mt-14 mb-5 text-2xl font-medium">Coming soon</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {comingSoonCategories.map((c) => (
          <Link key={c.slug} href={`/c/${c.slug}`} className="overflow-hidden rounded-2xl border border-dashed border-clay bg-white/60">
            <div className="aspect-[5/4] overflow-hidden opacity-80"><ComingSoonArt slug={c.slug} /></div>
            <div className="p-4"><h3 className="font-sans text-base font-semibold tracking-normal">{c.name}</h3><p className="text-xs font-semibold tracking-wide text-chilli uppercase">Coming soon</p></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
