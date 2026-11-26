"use server";

import { revalidatePath } from "next/cache";
import { exec, one } from "./db.ts";
import { requireRole } from "./auth/session.ts";
import { refreshRatings } from "./migrate.ts";
import { cleanReview } from "./reviews.ts";
import { purchaseOf } from "./review-data.ts";

export type ReviewState = { ok?: boolean; error?: string } | undefined;

const rq = (sql: string, params?: unknown[]) => exec(sql, params);

/** "Priya Sharma" → "Priya S." */
const shortName = (full: string) => {
  const [first, ...rest] = full.trim().split(/\s+/);
  const last = rest.at(-1);
  return (last ? `${first} ${last[0].toUpperCase()}.` : first || "Customer").slice(0, 80);
};

async function refresh(productId: number) {
  await refreshRatings(rq, [productId]);
  revalidatePath("/", "layout");
}

/** A customer who ordered the product adds or updates their review (one per product). */
export async function submitReview(_: ReviewState, f: FormData): Promise<ReviewState> {
  const u = await requireRole("customer");
  const productId = Number(f.get("productId"));
  const p = productId ? await one<{ id: number }>("SELECT id FROM products WHERE id = ? AND status = 'live'", [productId]) : null;
  if (!p) return { error: "This product isn't available any more." };
  const orderId = await purchaseOf(u.id, productId);
  if (!orderId) return { error: "You can review this once you've ordered it." };
  const r = cleanReview({ rating: f.get("rating"), title: f.get("title"), body: f.get("body") });
  if (!r.ok) return { error: r.error };
  await exec(
    `INSERT INTO reviews (product_id, user_id, order_id, name, rating, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE order_id = VALUES(order_id), name = VALUES(name), rating = VALUES(rating), title = VALUES(title), body = VALUES(body)`,
    [productId, u.id, orderId, shortName(u.name), r.rating, r.title, r.body],
  );
  await refresh(productId);
  return { ok: true };
}

export async function deleteMyReview(f: FormData) {
  const u = await requireRole("customer");
  const productId = Number(f.get("productId"));
  if (!productId) return;
  await exec("DELETE FROM reviews WHERE user_id = ? AND product_id = ?", [u.id, productId]);
  await refresh(productId);
}

/** Admin: hide or show a review. Hidden reviews don't count towards ratings. */
export async function setReviewStatus(f: FormData) {
  await requireRole("admin");
  const id = Number(f.get("id")), status = String(f.get("status"));
  if (!id || !["published", "hidden"].includes(status)) return;
  const r = await one<{ product_id: number }>("SELECT product_id FROM reviews WHERE id = ?", [id]);
  if (!r) return;
  await exec("UPDATE reviews SET status = ? WHERE id = ?", [status, id]);
  await refresh(r.product_id);
}

/** Admin: remove every default review, leaving only what customers wrote. Cannot be undone from the site. */
export async function removeDefaultReviews(f: FormData) {
  await requireRole("admin");
  if (f.get("confirm") !== "yes") return;
  await exec("DELETE FROM reviews WHERE is_sample = 1");
  await refreshRatings(rq);
  revalidatePath("/", "layout");
}
