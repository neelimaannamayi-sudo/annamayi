import { test } from "node:test";
import assert from "node:assert/strict";
import { breakdown, cleanReview, defaultReviews } from "./reviews.ts";

test("default reviews: 5 to 8 per product, deterministic, average near the target", () => {
  for (const [slug, target] of [["avakaya", 4.8], ["gongura-pickle", 4.5], ["mysore-pak", 4.2], ["x", 4.9]] as const) {
    const a = defaultReviews(slug, target), b = defaultReviews(slug, target);
    assert.deepEqual(a, b);
    assert.ok(a.length >= 5 && a.length <= 8);
    const avg = a.reduce((s, r) => s + r.rating, 0) / a.length;
    assert.ok(Math.abs(avg - target) <= 0.35, `${slug}: ${avg} vs ${target}`);
    assert.ok(a.every((r) => r.rating >= 3 && r.rating <= 5 && r.body.length > 10 && r.daysAgo > 0));
    assert.equal(new Set(a.map((r) => r.body)).size, a.length, "no repeated text within a product");
  }
});

test("breakdown counts stars and averages", () => {
  assert.deepEqual(breakdown({ 5: 3, 4: 1 }), { avg: 4.8, count: 4, stars: [3, 1, 0, 0, 0] });
  assert.deepEqual(breakdown({}), { avg: 0, count: 0, stars: [0, 0, 0, 0, 0] });
});

test("cleanReview validates stars and text", () => {
  assert.equal(cleanReview({ rating: 0, body: "lovely pickle, will buy" }).ok, false);
  assert.equal(cleanReview({ rating: 6, body: "lovely pickle, will buy" }).ok, false);
  assert.equal(cleanReview({ rating: 4, body: "short" }).ok, false);
  assert.deepEqual(cleanReview({ rating: "5", title: "  Like   home ", body: "  Tasted   great \r\n\r\n\r\n\r\nThanks " }),
    { ok: true, rating: 5, title: "Like home", body: "Tasted great \n\nThanks" });
});
