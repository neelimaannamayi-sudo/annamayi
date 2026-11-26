import type { Product, Variant } from "./data.ts";

/**
 * How a product reaches the customer.
 * - "courier": shelf-stable, packed and shipped anywhere in India (Shiprocket: Amazon Shipping, Delhivery, Blue Dart…)
 * - "local":   fresh or short-life food, delivered same day by a hyperlocal rider within the kitchen's city
 */
export type DeliveryMode = "courier" | "local";

export const LOCAL_MAX_SHELF_DAYS = 7;

export function shelfDays(shelfLife: string): number {
  const s = shelfLife.toLowerCase();
  if (s.includes("same day")) return 0;
  const n = parseInt(s, 10) || 0;
  if (s.includes("month")) return n * 30;
  if (s.includes("week")) return n * 7;
  return n;
}

export const deliveryMode = (p: Pick<Product, "shelfLife">): DeliveryMode =>
  shelfDays(p.shelfLife) <= LOCAL_MAX_SHELF_DAYS ? "local" : "courier";

/** Packed weight in kg, estimated from the variant label, plus packaging. */
export function variantWeightKg(v: Pick<Variant, "label">): number {
  const l = v.label.toLowerCase();
  const kg = l.match(/([\d.]+)\s*kg/);
  const g = l.match(/(\d+)\s*g\b/);
  let w = kg ? parseFloat(kg[1]) : g ? parseInt(g[1], 10) / 1000 : 0.5;
  const n = l.match(/(?:of|box of|pack of)\s*(\d+)/);
  if (!kg && !g && n) w = Math.max(0.25, parseInt(n[1], 10) * 0.035);
  if (l.includes("serves")) w = 0.45 * (parseInt(l.replace(/\D/g, ""), 10) || 2);
  return Math.round((w * 1.15 + 0.05) * 100) / 100; // jar/box + padding
}

/** First three digits of an Indian pincode identify the sorting district, close enough to "same city". */
export const sameCity = (a: string, b: string) => /^\d{6}$/.test(a) && /^\d{6}$/.test(b) && a.slice(0, 3) === b.slice(0, 3);

export const isPincode = (s: string) => /^[1-9]\d{5}$/.test(s);

export type ParcelLine = { chef: string; mode: DeliveryMode; price: number; qty: number; weightKg: number };

export type Parcel = { key: string; chef: string; mode: DeliveryMode; value: number; weightKg: number; items: number };

/** One parcel per (kitchen, delivery mode): a kitchen's pickles go by courier, its biryani by rider. */
export function splitParcels(lines: ParcelLine[]): Parcel[] {
  const map = new Map<string, Parcel>();
  for (const l of lines) {
    if (l.qty <= 0) continue;
    const key = `${l.chef}:${l.mode}`;
    const p = map.get(key) ?? { key, chef: l.chef, mode: l.mode, value: 0, weightKg: 0, items: 0 };
    p.value += l.price * l.qty;
    p.weightKg = Math.round((p.weightKg + l.weightKg * l.qty) * 100) / 100;
    p.items += l.qty;
    map.set(key, p);
  }
  return [...map.values()];
}
