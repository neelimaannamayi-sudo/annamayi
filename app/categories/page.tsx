import Link from "next/link";
import { categories } from "@/lib/data.ts";
import { liveProducts } from "@/lib/catalog.ts";
import ProductArt from "@/components/ProductArt.tsx";
import ProductThumb from "@/components/ProductThumb.tsx";

export const metadata = { title: "All categories" };

export default async function Categories() {
  const products = await liveProducts();
  return (
    <div className="container-page pt-10">
      <h1 className="mb-8 text-4xl font-medium">Browse the pantry</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {categories.map((c) => {
          const sample = products.find((p) => p.category === c.slug);
          return (
            <Link key={c.slug} href={`/c/${c.slug}`} className="overflow-hidden rounded-2xl border border-clay bg-white">
              <div className="aspect-[4/3] overflow-hidden"><div className="h-full w-full scale-125">{sample ? <ProductThumb p={sample} /> : <ProductArt slug={c.slug} name={c.name} category={c.slug} tone={c.tone} />}</div></div>
              <div className="p-4"><h2 className="font-sans text-base font-semibold tracking-normal">{c.name}</h2><p className="text-sm text-muted">{c.note}</p></div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
