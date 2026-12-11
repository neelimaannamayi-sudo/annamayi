import { cache } from "react";
import { q, one } from "./db.ts";
import { liveCategories, type Chef, type Diet, type Product, type Tone } from "./data.ts";

type ProductRow = {
  id: number; slug: string; name: string; local_name: string | null; category_slug: string; region: string; diet: Diet; spice: number;
  shelf_life: string; made_to_order: number; dispatch_days: number; tags: string | string[] | null; blurb: string; ingredients: string;
  storage: string | null; tone: Tone; image_url: string | null; status: Product["status"]; rating: number; reviews_count: number; created_at: string;
  b_slug: string; b_kitchen: string; b_city: string; b_verified: number; b_pincode: string;
  b_free: number | null; b_pack: number | null; b_disc_above: number | null; b_disc_pct: number | null;
};
type VariantRow = { id: number; product_id: number; label: string; price: number; mrp: number; in_stock: number; stock: number | null };

export type BrandRow = {
  id: number; user_id: number; slug: string; kitchen_name: string; owner_name: string; initials: string; city: string; region: string;
  pincode: string; address_line: string | null; state: string | null; phone: string; fssai_number: string | null; speciality: string; story: string | null;
  status: "pending" | "approved" | "rejected" | "suspended"; verified: number; rating: number; orders_count: number; since_year: number; admin_note: string | null;
  free_delivery_above: number | null; intl_packing_price: number | null; extra_discount_above: number | null; extra_discount_pct: number | null;
};

const parseTags = (t: ProductRow["tags"]): string[] => {
  if (Array.isArray(t)) return t;
  try { const v = JSON.parse(t ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
};

const PRODUCT_SELECT = `
  SELECT p.*, b.slug AS b_slug, b.kitchen_name AS b_kitchen, b.city AS b_city, b.verified AS b_verified, b.pincode AS b_pincode,
         b.free_delivery_above AS b_free, b.intl_packing_price AS b_pack, b.extra_discount_above AS b_disc_above, b.extra_discount_pct AS b_disc_pct
  FROM products p JOIN brands b ON b.id = p.brand_id`;

async function attach(rows: ProductRow[]): Promise<Product[]> {
  if (!rows.length) return [];
  const vs = await q<VariantRow>(`SELECT * FROM product_variants WHERE product_id IN (?) ORDER BY product_id, sort, id`, [rows.map((r) => r.id)]);
  const by = new Map<number, VariantRow[]>();
  for (const v of vs) by.set(v.product_id, [...(by.get(v.product_id) ?? []), v]);
  return rows
    .map((r) => ({
      id: r.id, slug: r.slug, name: r.name, localName: r.local_name ?? undefined, chef: r.b_slug, category: r.category_slug, region: r.region,
      diet: r.diet, spice: Math.min(3, Math.max(0, r.spice)) as Product["spice"], rating: Number(r.rating), reviews: r.reviews_count,
      shelfLife: r.shelf_life, madeToOrder: !!r.made_to_order, dispatchDays: r.dispatch_days, tags: parseTags(r.tags), blurb: r.blurb,
      ingredients: r.ingredients, storage: r.storage ?? "", createdAt: String(r.created_at).slice(0, 10), tone: r.tone, image: r.image_url,
      status: r.status,
      brand: {
        slug: r.b_slug, kitchen: r.b_kitchen, city: r.b_city, verified: !!r.b_verified, pincode: r.b_pincode,
        terms: { freeAbove: r.b_free, packPrice: r.b_pack, discAbove: r.b_disc_above, discPct: r.b_disc_pct },
      },
      variants: (by.get(r.id) ?? []).map((v) => ({ id: String(v.id), label: v.label, price: v.price, mrp: v.mrp, inStock: !!v.in_stock, stock: v.stock })),
    }))
    .filter((p) => p.variants.length > 0);
}

/** On sale: approved kitchen, live product, and a category that is open (not "coming soon"). */
const LIVE = `p.status = 'live' AND b.status = 'approved' AND p.category_slug IN (${liveCategories.map((c) => `'${c.slug}'`).join(", ")})`;

/** Everything customers can see. Cached per request. */
export const liveProducts = cache(async (): Promise<Product[]> =>
  attach(await q<ProductRow>(`${PRODUCT_SELECT} WHERE ${LIVE} ORDER BY p.created_at DESC`)));

export const liveProduct = cache(async (slug: string) => (await liveProducts()).find((p) => p.slug === slug) ?? null);

export async function productsForBrand(brandId: number) {
  return attach(await q<ProductRow>(`${PRODUCT_SELECT} WHERE p.brand_id = ? ORDER BY p.updated_at DESC`, [brandId]));
}

export async function productsByStatus(status: NonNullable<Product["status"]>) {
  return attach(await q<ProductRow>(`${PRODUCT_SELECT} WHERE p.status = ? ORDER BY p.updated_at DESC`, [status]));
}

export async function productById(id: number) {
  return (await attach(await q<ProductRow>(`${PRODUCT_SELECT} WHERE p.id = ?`, [id])))[0] ?? null;
}

export const toChef = (b: BrandRow): Chef => ({
  id: b.id, slug: b.slug, name: b.owner_name, kitchen: b.kitchen_name, city: b.city, region: b.region, since: b.since_year,
  rating: Number(b.rating), orders: b.orders_count, verified: !!b.verified, story: b.story ?? "", speciality: b.speciality,
  initials: b.initials, pincode: b.pincode,
});

/** Approved kitchens that have something on sale right now. */
export const approvedBrands = cache(async (): Promise<Chef[]> =>
  (await q<BrandRow>(`SELECT b.* FROM brands b WHERE b.status = 'approved' AND EXISTS (SELECT 1 FROM products p WHERE p.brand_id = b.id AND ${LIVE}) ORDER BY (b.slug = 'annamayi') DESC, b.orders_count DESC, b.id`)).map(toChef));

export const approvedBrand = cache(async (slug: string) => {
  const b = await one<BrandRow>(`SELECT * FROM brands WHERE slug = ? AND status = 'approved'`, [slug]);
  return b ? toChef(b) : null;
});

export const brandBySlugAny = (slug: string) => one<BrandRow>(`SELECT * FROM brands WHERE slug = ?`, [slug]);
export const brandForUser = (userId: number) => one<BrandRow>(`SELECT * FROM brands WHERE user_id = ?`, [userId]);
