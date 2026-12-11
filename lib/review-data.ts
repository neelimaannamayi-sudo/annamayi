/* Reading reviews and checking who may write one. Server only. */
import { q, one } from "./db.ts";
import { breakdown, type Breakdown, type Review } from "./reviews.ts";

type Row = {
  id: number; product_id: number; user_id: number | null; name: string; city: string | null; rating: number; title: string | null;
  body: string; is_sample: number; status: Review["status"]; created_at: string;
  p_slug?: string; p_name?: string; b_kitchen?: string;
};

const toReview = (r: Row): Review => ({
  id: r.id, productId: r.product_id, userId: r.user_id, name: r.name, city: r.city, rating: r.rating, title: r.title, body: r.body,
  sample: !!r.is_sample, status: r.status, createdAt: String(r.created_at),
  product: r.p_slug ? { slug: r.p_slug, name: r.p_name!, kitchen: r.b_kitchen! } : undefined,
});

export type ReviewSort = "recent" | "highest" | "lowest";
const ORDER: Record<ReviewSort, string> = {
  recent: "r.created_at DESC, r.id DESC",
  highest: "r.rating DESC, r.created_at DESC, r.id DESC",
  lowest: "r.rating ASC, r.created_at DESC, r.id DESC",
};
export const parseSort = (s: unknown): ReviewSort => (s === "highest" || s === "lowest" ? s : "recent");
export const parseStars = (s: unknown) => { const n = Number(s); return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null; };

/** Published reviews of one product. Customers' own reviews come before default ones when sorted by recent. */
export async function productReviews(productId: number, opts: { stars?: number | null; sort?: ReviewSort; limit?: number; offset?: number } = {}) {
  const where = ["r.product_id = ?", "r.status = 'published'"], params: unknown[] = [productId];
  if (opts.stars) { where.push("r.rating = ?"); params.push(opts.stars); }
  const rows = await q<Row>(
    `SELECT r.* FROM reviews r WHERE ${where.join(" AND ")} ORDER BY ${ORDER[opts.sort ?? "recent"]} LIMIT ? OFFSET ?`,
    [...params, opts.limit ?? 50, opts.offset ?? 0],
  );
  return rows.map(toReview);
}

export async function productBreakdown(productId: number): Promise<Breakdown> {
  const rows = await q<{ rating: 1 | 2 | 3 | 4 | 5; n: number }>(
    "SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = ? AND status = 'published' GROUP BY rating", [productId]);
  return breakdown(Object.fromEntries(rows.map((r) => [r.rating, Number(r.n)])));
}

const JOINED = `SELECT r.*, p.slug AS p_slug, p.name AS p_name, b.kitchen_name AS b_kitchen
  FROM reviews r JOIN products p ON p.id = r.product_id JOIN brands b ON b.id = p.brand_id`;

/** Reviews across the whole shop, for the public reviews page (live products of approved kitchens only). */
export async function shopReviews(opts: { stars?: number | null; sort?: ReviewSort; limit?: number; offset?: number } = {}) {
  const where = ["r.status = 'published'", "p.status = 'live'", "b.status = 'approved'"], params: unknown[] = [];
  if (opts.stars) { where.push("r.rating = ?"); params.push(opts.stars); }
  const [rows, counts] = await Promise.all([
    q<Row>(`${JOINED} WHERE ${where.join(" AND ")} ORDER BY ${ORDER[opts.sort ?? "recent"]} LIMIT ? OFFSET ?`, [...params, opts.limit ?? 30, opts.offset ?? 0]),
    q<{ rating: 1 | 2 | 3 | 4 | 5; n: number }>(
      `SELECT r.rating, COUNT(*) AS n FROM reviews r JOIN products p ON p.id = r.product_id JOIN brands b ON b.id = p.brand_id
        WHERE r.status = 'published' AND p.status = 'live' AND b.status = 'approved' GROUP BY r.rating`),
  ]);
  return { reviews: rows.map(toReview), stats: breakdown(Object.fromEntries(counts.map((r) => [r.rating, Number(r.n)]))) };
}

/** Every review of one kitchen's products, hidden ones included. */
export async function brandReviews(brandId: number, limit = 200) {
  return (await q<Row>(`${JOINED} WHERE p.brand_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT ?`, [brandId, limit])).map(toReview);
}

/** For admin moderation. */
export async function allReviews(opts: { filter?: "all" | "customer" | "default" | "hidden"; limit?: number } = {}) {
  const where = { all: "1", customer: "r.is_sample = 0", default: "r.is_sample = 1", hidden: "r.status = 'hidden'" }[opts.filter ?? "all"];
  return (await q<Row>(`${JOINED} WHERE ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ?`, [opts.limit ?? 300])).map(toReview);
}

export async function reviewCounts() {
  return (await one<{ total: number; customer: number; sample: number; hidden: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(is_sample = 0), 0) AS customer, COALESCE(SUM(is_sample = 1), 0) AS sample,
            COALESCE(SUM(status = 'hidden'), 0) AS hidden FROM reviews`))!;
}

export async function myReview(userId: number, productId: number) {
  const r = await one<Row>("SELECT * FROM reviews WHERE user_id = ? AND product_id = ?", [userId, productId]);
  return r ? toReview(r) : null;
}

type OrderRow = { id: number; order_code: string; items: string; status: string; created_at: string; total: number; b_kitchen: string;
  awb: string | null; tracking_status: string | null; tracked_at: string | null };
type Item = { variantId?: string; name: string; label: string; price: number; qty: number };

/** The customer's orders, each item linked to its product so it can be reviewed. */
export async function customerOrders(userId: number) {
  const orders = await q<OrderRow>(
    `SELECT o.id, o.order_code, o.items, o.status, o.created_at, o.total, o.awb, o.tracking_status, o.tracked_at, b.kitchen_name AS b_kitchen
       FROM orders o JOIN brands b ON b.id = o.brand_id WHERE o.customer_id = ? ORDER BY o.created_at DESC, o.id DESC LIMIT 100`,
    [userId],
  );
  const parsed = orders.map((o) => ({ ...o, list: (() => { try { return JSON.parse(o.items) as Item[]; } catch { return []; } })() }));
  const variantIds = [...new Set(parsed.flatMap((o) => o.list.map((i) => Number(i.variantId)).filter((n) => n > 0)))];
  const products = variantIds.length
    ? await q<{ vid: number; pid: number; slug: string; live: number }>(
        `SELECT v.id AS vid, p.id AS pid, p.slug, (p.status = 'live') AS live FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id IN (?)`,
        [variantIds])
    : [];
  const byVariant = new Map(products.map((p) => [p.vid, p]));
  const mine = await q<{ product_id: number; rating: number }>("SELECT product_id, rating FROM reviews WHERE user_id = ?", [userId]);
  const rated = new Map(mine.map((m) => [m.product_id, m.rating]));
  return parsed.map((o) => ({
    id: o.id, code: o.order_code, status: o.status, createdAt: o.created_at, total: o.total, kitchen: o.b_kitchen, awb: o.awb, tracking: o.tracking_status, trackedAt: o.tracked_at,
    items: o.list.map((i) => {
      const p = byVariant.get(Number(i.variantId));
      return { name: i.name, label: i.label, qty: i.qty, price: i.price, slug: p?.live ? p.slug : null, productId: p?.pid ?? null, myRating: p ? rated.get(p.pid) ?? null : null };
    }),
  }));
}

/** The customer's most recent order (not cancelled) that contains this product, or null if they never ordered it. */
export async function purchaseOf(userId: number, productId: number): Promise<number | null> {
  const variants = new Set((await q<{ id: number }>("SELECT id FROM product_variants WHERE product_id = ?", [productId])).map((v) => String(v.id)));
  if (!variants.size) return null;
  const orders = await q<{ id: number; items: string }>(
    "SELECT id, items FROM orders WHERE customer_id = ? AND status <> 'cancelled' ORDER BY created_at DESC, id DESC LIMIT 200", [userId]);
  for (const o of orders) {
    try { if ((JSON.parse(o.items) as Item[]).some((i) => variants.has(String(i.variantId)))) return o.id; } catch { /* skip bad row */ }
  }
  return null;
}
