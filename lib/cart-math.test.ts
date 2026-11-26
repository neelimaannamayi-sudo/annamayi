import { test } from "node:test";
import assert from "node:assert/strict";
import { cartTotals } from "./cart-math.ts";
import type { DeliveryMode } from "./delivery.ts";

const line = (chef: string, price: number, qty: number, mode: DeliveryMode = "courier", mrp = price) =>
  ({ variantId: `${chef}-${price}-${mode}`, productSlug: "x", chef, mode, weightKg: 0.3, price, mrp, qty });

test("one parcel per kitchen and delivery mode", () => {
  const t = cartTotals([line("a", 100, 1), line("a", 300, 1, "local"), line("b", 200, 1), line("a", 50, 2)]);
  assert.deepEqual(t.parcels.map((p) => p.key).sort(), ["a:courier", "a:local", "b:courier"]);
  assert.equal(t.parcels.find((p) => p.key === "a:courier")!.value, 200);
  assert.equal(t.parcels.find((p) => p.key === "a:courier")!.weightKg, 0.9);
});

test("estimates until quoted, then uses the chosen carrier price", () => {
  const lines = [line("a", 100, 1), line("b", 200, 1, "local")];
  const est = cartTotals(lines);
  assert.equal(est.delivery, 49 + 59);
  assert.equal(est.estimated, true);
  const q = cartTotals(lines, undefined, { "a:courier": 62, "b:local": 81 });
  assert.equal(q.delivery, 143);
  assert.equal(q.estimated, false);
});

test("free courier delivery only when the kitchen sets it up; fresh parcels never free", () => {
  const quotes = { "a:courier": 70, "b:local": 75 };
  const lines = [line("a", 500, 1), line("b", 900, 1, "local")];
  const none = cartTotals(lines, undefined, quotes);
  assert.equal(none.delivery, 145); // no kitchen offer = customer pays
  assert.equal(none.kitchens.find((k) => k.chef === "a")!.toFreeDelivery, 0);
  const t = cartTotals(lines, undefined, quotes, { terms: { a: { freeAbove: 499 }, b: { freeAbove: 100 } } });
  assert.equal(t.delivery, 75);
  assert.equal(t.total, 1475);
});

test("no offers unless configured: no packing, no extra discount", () => {
  const t = cartTotals([line("a", 5000, 1)], undefined, {}, { choices: { a: { intlPacking: true } } });
  assert.equal(t.kitchens[0].packing, 0);
  assert.equal(t.kitchens[0].terms.packPrice, 0);
  assert.equal(t.kitchens[0].extraDiscount, 0);
  assert.equal(t.kitchens[0].terms.extra, null);
});

test("coupons", () => {
  assert.equal(cartTotals([line("a", 3000, 1)], "anna10").discount, 150);
  assert.equal(cartTotals([line("a", 400, 1)], "ANNA10").discount, 40);
  assert.equal(cartTotals([line("a", 599, 1)], "FIRSTBITE").discount, 0);
  assert.equal(cartTotals([line("a", 600, 1)], "FIRSTBITE").discount, 100);
  assert.equal(cartTotals([line("a", 600, 1)], "NOPE").discount, 0);
});

test("ignores zero quantities and reports MRP savings", () => {
  const t = cartTotals([line("a", 80, 2, "courier", 100), line("b", 50, 0)]);
  assert.equal(t.items, 2);
  assert.equal(t.mrpSavings, 40);
  assert.equal(t.parcels.length, 1);
});

test("stock helpers: switch, count and quantity cap", async () => {
  const { isAvailable, maxQty, lowStock } = await import("./data.ts");
  const v = { id: "1", label: "250 g", price: 100, mrp: 100 };
  assert.equal(isAvailable(v), true);
  assert.equal(maxQty(v), 20);
  assert.equal(maxQty({ ...v, stock: 6 }), 6);
  assert.equal(lowStock({ ...v, stock: 6 }), 6);
  assert.equal(isAvailable({ ...v, stock: 0 }), false);
  assert.equal(isAvailable({ ...v, inStock: false, stock: 40 }), false);
  assert.equal(maxQty({ ...v, inStock: false }), 0);
  assert.equal(lowStock({ ...v, stock: 60 }), null);
});

test("per-kitchen terms: own free-delivery amount, packing and extra discount", () => {
  const lines = [line("a", 1000, 2), line("a", 500, 2), line("b", 300, 1)];
  const t = cartTotals(lines, undefined, { "a:courier": 60, "b:courier": 55 }, {
    terms: { a: { freeAbove: 5000, packPrice: 60, discAbove: 3000, discPct: 5 }, b: { freeAbove: 250, packPrice: 0 } },
    choices: { a: { intlPacking: true }, b: { intlPacking: true } },
  });
  const a = t.kitchens.find((k) => k.chef === "a")!, b = t.kitchens.find((k) => k.chef === "b")!;
  assert.equal(a.subtotal, 3000);
  assert.equal(a.extraDiscount, 150); // 5% of 3000
  assert.equal(a.packs, 4);
  assert.equal(a.packing, 240); // 4 packs × ₹60
  assert.equal(a.toFreeDelivery, 2000); // own threshold ₹5000
  assert.equal(a.delivery, 60);
  assert.equal(b.packing, 0); // kitchen b doesn't offer packing
  assert.equal(b.delivery, 0); // b's threshold ₹250 reached
  assert.equal(t.total, 3300 + 60 + 240 - 150);
});

test("extra discount shows how much more is needed until unlocked", () => {
  const t = cartTotals([line("a", 1000, 2)], undefined, {}, { terms: { a: { discAbove: 3000, discPct: 5 } } });
  assert.equal(t.kitchens[0].extraDiscount, 0);
  assert.equal(t.kitchens[0].toExtraDiscount, 1000);
  assert.equal(t.kitchens[0].packing, 0); // not chosen
});
