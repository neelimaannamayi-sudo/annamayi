// Builds in-memory Products from the seed data, for unit tests (no database needed).
import { sampleChefs, sampleProducts } from "../db/sample-data.mts";
import type { Product } from "./data.ts";

const chefs = new Map(sampleChefs.map((c) => [c.slug, c]));

export const fixtureProducts: Product[] = sampleProducts.map((s, i) => {
  const c = chefs.get(s.chef)!;
  return {
    ...s, id: i + 1, status: "live",
    brand: { slug: c.slug, kitchen: c.kitchen, city: c.city, verified: c.verified, pincode: c.pincode },
    variants: s.variants.map(([label, price, mrp], j) => ({ id: `${i + 1}-${j}`, label, price, mrp })),
  };
});
