import { lowestPrice, type Product } from "./data.ts";

export type SortKey = "relevance" | "popular" | "rating" | "price-asc" | "price-desc" | "newest";

export type Filters = {
  q?: string;
  category?: string[];
  region?: string[];
  diet?: string[];
  spice?: number[];
  maxPrice?: number;
  minRating?: number;
  tags?: string[];
  sameDay?: boolean;
};


function score(p: Product, q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return 1;
  const hay = {
    name: `${p.name} ${p.localName ?? ""}`.toLowerCase(),
    meta: `${p.category} ${p.region} ${p.tags.join(" ")} ${p.brand ? `${p.brand.kitchen} ${p.brand.city}` : ""}`.toLowerCase(),
    body: `${p.blurb} ${p.ingredients}`.toLowerCase(),
  };
  let total = 0;
  for (const t of terms) {
    const s = hay.name.includes(t) ? 5 : hay.meta.includes(t) ? 3 : hay.body.includes(t) ? 1 : 0;
    if (!s) return 0; // every term must match somewhere
    total += s;
  }
  return total;
}

export function searchProducts(all: Product[], f: Filters, sort: SortKey = "relevance") {
  const q = f.q?.trim() ?? "";
  const scored = all
    .map((p) => ({ p, s: score(p, q) }))
    .filter(({ p, s }) => {
      if (!s) return false;
      if (f.category?.length && !f.category.includes(p.category)) return false;
      if (f.region?.length && !f.region.includes(p.region)) return false;
      if (f.diet?.length && !f.diet.includes(p.diet)) return false;
      if (f.spice?.length && !f.spice.includes(p.spice)) return false;
      if (f.maxPrice && lowestPrice(p) > f.maxPrice) return false;
      if (f.minRating && p.rating < f.minRating) return false;
      if (f.tags?.length && !f.tags.every((t) => p.tags.includes(t))) return false;
      if (f.sameDay && p.dispatchDays !== 0) return false;
      return true;
    });

  const cmp: Record<SortKey, (a: (typeof scored)[0], b: (typeof scored)[0]) => number> = {
    relevance: (a, b) => b.s - a.s || b.p.reviews - a.p.reviews,
    popular: (a, b) => b.p.reviews - a.p.reviews,
    rating: (a, b) => b.p.rating - a.p.rating || b.p.reviews - a.p.reviews,
    "price-asc": (a, b) => lowestPrice(a.p) - lowestPrice(b.p),
    "price-desc": (a, b) => lowestPrice(b.p) - lowestPrice(a.p),
    newest: (a, b) => b.p.createdAt.localeCompare(a.p.createdAt),
  };
  return scored.sort(cmp[sort]).map((x) => x.p);
}
