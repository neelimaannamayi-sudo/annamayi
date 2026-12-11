"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exec, one, tx } from "./db.ts";
import { requireRole } from "./auth/session.ts";
import { brandForUser } from "./catalog.ts";
import { categories, liveCategories, regions, tagLabels, type Tone } from "./data.ts";
import { slugify } from "./slug.ts";
import { deleteImage, saveImage } from "./uploads.ts";
import { isPincode } from "./delivery.ts";
import type { FormState } from "./auth/actions.ts";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const TONE_BY_CATEGORY: Record<string, Tone> = Object.fromEntries(categories.map((c) => [c.slug, c.tone]));

async function myBrand() {
  const u = await requireRole("brand");
  const b = await brandForUser(u.id);
  if (!b) redirect("/brand/register");
  return b;
}

export async function saveProduct(_: FormState, f: FormData): Promise<FormState> {
  const brand = await myBrand();
  const id = Number(f.get("id")) || null;
  const fields = Object.fromEntries(["name", "localName", "category", "region", "diet", "spice", "shelfLife", "dispatchDays", "blurb", "ingredients", "storage"].map((k) => [k, str(f, k)]));

  const existing = id ? await one<{ id: number; status: string; image_url: string | null }>("SELECT id, status, image_url FROM products WHERE id = ? AND brand_id = ?", [id, brand.id]) : null;
  if (id && !existing) return { error: "Product not found." };

  if (fields.name.length < 3) return { error: "Give the product a name.", fields };
  if (!liveCategories.some((c) => c.slug === fields.category)) return { error: `Pick a category. Right now Annamayi sells ${liveCategories.map((c) => c.name.toLowerCase()).join(" and ")}.`, fields };
  if (!regions.includes(fields.region)) return { error: "Pick a region.", fields };
  if (!["veg", "nonveg", "egg"].includes(fields.diet)) return { error: "Pick veg, egg or non-veg.", fields };
  if (!/^\d+\s*(day|days|month|months)$|^Same day$/i.test(fields.shelfLife)) return { error: 'Shelf life should look like "Same day", "5 days" or "6 months".', fields };
  if (fields.blurb.length < 20) return { error: "Write a short description (at least 20 characters).", fields };
  if (fields.ingredients.length < 3) return { error: "List the ingredients.", fields };

  // Sizes
  const all = (k: string) => f.getAll(k).map(String);
  const labels = all("vLabel"), ids = all("vId"), prices = all("vPrice").map(Number), mrps = all("vMrp").map(Number), ins = all("vInStock"), stocks = all("vStock");
  const variants = labels
    .map((label, i) => ({
      id: Number(ids[i]) || null,
      label: label.trim(), price: Math.round(prices[i]), mrp: Math.round(mrps[i] || prices[i]),
      inStock: ins[i] !== "0",
      // Optional count of how many can be made; blank = no limit.
      stock: stocks[i]?.trim() === "" || stocks[i] == null ? null : Math.round(Number(stocks[i])),
    }))
    .filter((v) => v.label);
  if (!variants.length) return { error: "Add at least one size with a price.", fields };
  for (const v of variants) {
    if (!(v.price >= 10 && v.price <= 100000)) return { error: `Check the price for "${v.label}".`, fields };
    if (v.mrp < v.price) return { error: `MRP for "${v.label}" can't be below the selling price.`, fields };
    if (v.stock != null && !(Number.isInteger(v.stock) && v.stock >= 0 && v.stock <= 100000)) return { error: `"Can make" for "${v.label}" should be a whole number, or blank for no limit.`, fields };
  }

  const tags = f.getAll("tags").map(String).filter((t) => t in tagLabels);
  if (f.get("madeToOrder") && !tags.includes("made-to-order")) tags.push("made-to-order");

  let imageUrl = existing?.image_url ?? null;
  const file = f.get("image");
  if (file instanceof File && file.size > 0) {
    const r = await saveImage(file);
    if (r.error) return { error: r.error, fields };
    await deleteImage(imageUrl);
    imageUrl = r.url!;
  } else if (f.get("removeImage")) {
    await deleteImage(imageUrl);
    imageUrl = null;
  }

  const spice = Math.min(3, Math.max(0, Number(fields.spice) || 0));
  const dispatch = Math.min(14, Math.max(0, Number(fields.dispatchDays) || 0));
  const cols = [fields.category, fields.name, fields.localName || null, fields.region, fields.diet, spice, fields.shelfLife, f.get("madeToOrder") ? 1 : 0, dispatch, JSON.stringify(tags), fields.blurb, fields.ingredients, fields.storage, TONE_BY_CATEGORY[fields.category] ?? "chilli", imageUrl];

  await tx(async (t) => {
    let pid = id!;
    if (existing) {
      // Edits to a live product stay live; rejected ones go back for review.
      const status = existing.status === "rejected" ? "pending" : existing.status;
      await t.exec(
        `UPDATE products SET category_slug=?, name=?, local_name=?, region=?, diet=?, spice=?, shelf_life=?, made_to_order=?, dispatch_days=?, tags=?, blurb=?, ingredients=?, storage=?, tone=?, image_url=?, status=? WHERE id=?`,
        [...cols, status, pid],
      );
    } else {
      let slug = slugify(`${fields.name}-${brand.slug}`);
      if ((await t.q("SELECT id FROM products WHERE slug = ?", [slug])).length) slug = `${slug}-${Date.now().toString(36)}`;
      const r = await t.exec(
        `INSERT INTO products (category_slug, name, local_name, region, diet, spice, shelf_life, made_to_order, dispatch_days, tags, blurb, ingredients, storage, tone, image_url, brand_id, slug, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [...cols, brand.id, slug],
      );
      pid = r.insertId;
    }
    // Update sizes in place (keeps their ids, so customers' carts still match), add new ones, drop removed ones.
    const current = existing ? (await t.q<{ id: number }>("SELECT id FROM product_variants WHERE product_id = ?", [pid])).map((r) => r.id) : [];
    const kept: number[] = [];
    for (const [i, v] of variants.entries()) {
      if (v.id && current.includes(v.id)) {
        await t.exec("UPDATE product_variants SET label=?, price=?, mrp=?, in_stock=?, stock=?, sort=? WHERE id=?", [v.label, v.price, v.mrp, v.inStock ? 1 : 0, v.stock, i, v.id]);
        kept.push(v.id);
      } else {
        await t.exec("INSERT INTO product_variants (product_id, label, price, mrp, in_stock, stock, sort) VALUES (?, ?, ?, ?, ?, ?, ?)", [pid, v.label, v.price, v.mrp, v.inStock ? 1 : 0, v.stock, i]);
      }
    }
    const gone = current.filter((id) => !kept.includes(id));
    if (gone.length) await t.exec("DELETE FROM product_variants WHERE id IN (?)", [gone]);
  });

  revalidatePath("/", "layout");
  redirect("/brand?saved=1");
}

export async function deleteProduct(f: FormData) {
  const brand = await myBrand();
  const id = Number(f.get("id"));
  const p = await one<{ image_url: string | null }>("SELECT image_url FROM products WHERE id = ? AND brand_id = ?", [id, brand.id]);
  if (p) {
    await exec("DELETE FROM products WHERE id = ? AND brand_id = ?", [id, brand.id]);
    await deleteImage(p.image_url);
  }
  revalidatePath("/", "layout");
  redirect("/brand");
}

export async function saveBrandProfile(_: FormState, f: FormData): Promise<FormState> {
  const brand = await myBrand();
  const fields = Object.fromEntries(["kitchen", "city", "region", "pincode", "addressLine", "state", "phone", "fssai", "speciality", "story", "freeAbove", "packPrice", "discAbove", "discPct"].map((k) => [k, str(f, k)]));
  // Cart offers: blank = site default / none.
  const num = (k: string) => (fields[k] === "" ? null : /^\d+$/.test(fields[k]) ? Number(fields[k]) : NaN);
  const freeAbove = num("freeAbove"), packPrice = num("packPrice"), discAbove = num("discAbove"), discPct = num("discPct");
  if (Number.isNaN(freeAbove) || (freeAbove != null && freeAbove > 100000)) return { error: "Free delivery amount should be a whole number of rupees, or blank.", fields };
  if (Number.isNaN(packPrice) || (packPrice != null && packPrice > 2000)) return { error: "International packing price should be ₹0 to ₹2,000, or blank.", fields };
  if (Number.isNaN(discAbove) || Number.isNaN(discPct) || (discPct != null && (discPct < 1 || discPct > 50)) || (discAbove != null && discAbove > 1000000))
    return { error: "Extra discount: enter an amount in rupees and a percentage from 1 to 50.", fields };
  if ((discAbove == null) !== (discPct == null)) return { error: "For an extra discount, fill both the amount and the percentage (or leave both blank).", fields };
  if (fields.kitchen.length < 3) return { error: "Brand name is too short.", fields };
  if (!fields.city) return { error: "City is required.", fields };
  if (!regions.includes(fields.region)) return { error: "Pick a region.", fields };
  if (!isPincode(fields.pincode)) return { error: "Enter a 6-digit pickup pincode.", fields };
  if (!/^[6-9]\d{9}$/.test(fields.phone)) return { error: "Enter a 10-digit mobile number.", fields };
  if (fields.addressLine.length > 200 || fields.state.length > 60) return { error: "Pickup address is too long.", fields };
  if (fields.addressLine && fields.addressLine.length < 8) return { error: "Enter the full pickup address (door no., street, area).", fields };
  if (fields.fssai && !/^\d{14}$/.test(fields.fssai)) return { error: "FSSAI numbers are 14 digits.", fields };
  await exec(
    `UPDATE brands SET kitchen_name=?, city=?, region=?, pincode=?, address_line=?, state=?, phone=?, fssai_number=?, speciality=?, story=?,
       free_delivery_above=?, intl_packing_price=?, extra_discount_above=?, extra_discount_pct=? WHERE id=?`,
    [fields.kitchen, fields.city, fields.region, fields.pincode, fields.addressLine || null, fields.state || null, fields.phone, fields.fssai || null, fields.speciality, fields.story,
      freeAbove, packPrice, discAbove, discPct, brand.id],
  );
  revalidatePath("/", "layout");
  return { error: undefined, fields: { ...fields, saved: "1" } };
}

/**
 * Quick stock changes from the kitchen's product list: the in-stock switch and/or the
 * "can make" count (null = no limit).
 */
export async function setVariantStock(variantId: number, change: { inStock?: boolean; stock?: number | null }): Promise<{ ok: boolean }> {
  const brand = await myBrand();
  const sets: string[] = [], vals: unknown[] = [];
  if (typeof change.inStock === "boolean") { sets.push("v.in_stock = ?"); vals.push(change.inStock ? 1 : 0); }
  if (change.stock !== undefined) {
    if (change.stock !== null && !(Number.isInteger(change.stock) && change.stock >= 0 && change.stock <= 100000)) return { ok: false };
    sets.push("v.stock = ?"); vals.push(change.stock);
  }
  if (!sets.length) return { ok: false };
  const r = await exec(
    `UPDATE product_variants v JOIN products p ON p.id = v.product_id SET ${sets.join(", ")} WHERE v.id = ? AND p.brand_id = ?`,
    [...vals, variantId, brand.id],
  );
  revalidatePath("/", "layout");
  return { ok: r.affectedRows > 0 };
}
