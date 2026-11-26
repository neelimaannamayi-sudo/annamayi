import { Suspense } from "react";
import Catalog from "@/components/Catalog.tsx";
import { liveProducts } from "@/lib/catalog.ts";

export const metadata = { title: "Search home-made food" };

export default async function SearchPage() {
  const products = await liveProducts();
  return (
    <div className="container-page pt-10">
      <p className="eyebrow mb-2">Browse everything</p>
      <h1 className="mb-10 text-4xl font-medium md:text-5xl">All home-made food</h1>
      <Suspense><Catalog products={products} /></Suspense>
    </div>
  );
}
