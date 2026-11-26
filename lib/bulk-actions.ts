"use server";

import { revalidatePath } from "next/cache";
import { one, q, tx } from "./db.ts";
import { currentUser } from "./auth/session.ts";
import { brandForUser } from "./catalog.ts";
import { categories, type Tone } from "./data.ts";
import { slugify } from "./slug.ts";
import { buildBulk, parseCsv } from "./bulk.ts";

const TONE_BY_CATEGORY: Record<string, Tone> = Object.fromEntries(categories.map((c) => [c.slug, c.tone]));
const MAX_BYTES = 2_000_000;

export type BulkImportResult = { ok: true; imported: number; skipped: number; sizes: number } | { ok: false; error: string };

/** Products the current user may bulk-upload into: their own kitchen, or (admin) any kitchen. */
async function targetBrand(brandId?: number) {
  const u = await currentUser();
  if (!u) return null;
  if (u.role === "brand") {
    const b = await brandForUser(u.id);
    return b && (!brandId || brandId === b.id) ? { id: b.id, slug: b.slug } : null;
  }
  if (u.role === "admin" && brandId) return one<{ id: number; slug: string }>("SELECT id, slug FROM brands WHERE id = ?", [brandId]);
  return null;
}

/** Names already used by this kitchen, so the preview can flag duplicates. */
export async function existingProductNames(brandId?: number): Promise<string[]> {
  const b = await targetBrand(brandId);
  if (!b) return [];
  return (await q<{ name: string }>("SELECT name FROM products WHERE brand_id = ?", [b.id])).map((r) => r.name);
}

/**
 * Re-validates the CSV on the server (never trusts the browser preview) and imports every
 * product without errors. All imported products go to admin review as "pending".
 */
export async function bulkImport(csv: string, brandId?: number): Promise<BulkImportResult> {
  const b = await targetBrand(brandId);
  if (!b) return { ok: false, error: "You don't have access to upload products for this kitchen." };
  if (typeof csv !== "string" || !csv.trim()) return { ok: false, error: "The file is empty." };
  if (csv.length > MAX_BYTES) return { ok: false, error: "The file is too large. Split it into smaller files (up to 1,000 rows)." };

  const names = (await q<{ name: string }>("SELECT name FROM products WHERE brand_id = ?", [b.id])).map((r) => r.name);
  const { products, fileErrors } = buildBulk(parseCsv(csv), names);
  if (!products.length) return { ok: false, error: fileErrors[0] ?? "No products found in the file." };

  const good = products.filter((p) => !p.errors.length);
  if (!good.length) return { ok: false, error: "Every product in the file has a problem. Fix the highlighted rows and upload again." };

  let sizes = 0;
  await tx(async (t) => {
    for (const p of good) {
      let slug = slugify(`${p.name}-${b.slug}`);
      if ((await t.q("SELECT id FROM products WHERE slug = ?", [slug])).length) slug = `${slug}-${Date.now().toString(36)}${Math.floor(Math.random() * 100)}`;
      const r = await t.exec(
        `INSERT INTO products (category_slug, name, local_name, region, diet, spice, shelf_life, made_to_order, dispatch_days, tags, blurb, ingredients, storage, tone, image_url, brand_id, slug, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 'pending')`,
        [p.category, p.name, p.localName || null, p.region, p.diet, p.spice, p.shelfLife, p.madeToOrder ? 1 : 0, p.dispatchDays, JSON.stringify(p.tags), p.blurb, p.ingredients, p.storage, TONE_BY_CATEGORY[p.category] ?? "chilli", b.id, slug],
      );
      for (const [i, v] of p.variants.entries()) {
        await t.exec("INSERT INTO product_variants (product_id, label, price, mrp, in_stock, stock, sort) VALUES (?, ?, ?, ?, ?, ?, ?)", [r.insertId, v.label, v.price, v.mrp, v.inStock ? 1 : 0, v.stock, i]);
        sizes++;
      }
    }
  });

  revalidatePath("/", "layout");
  return { ok: true, imported: good.length, skipped: products.length - good.length, sizes };
}
