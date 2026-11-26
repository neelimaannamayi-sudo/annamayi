import type { Product } from "@/lib/data.ts";
import ProductArt from "./ProductArt.tsx";

/** The seller's photo if there is one, otherwise the illustrated label. */
export default function ProductThumb({ p, className = "" }: { p: Product; className?: string }) {
  if (p.image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.image} alt={p.name} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  return <ProductArt slug={p.slug} name={p.name} localName={p.localName} category={p.category} tone={p.tone} className={className} />;
}
