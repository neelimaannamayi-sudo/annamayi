import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtureProducts as products } from "../test-fixtures.ts";
import { makeToolbox, toolDefinitions } from "./tools.ts";
import { deliveryMode } from "../delivery.ts";

const empty = { items: [], coupon: "" };
const parse = (r: { content: string }) => JSON.parse(r.content);

test("every tool definition has a handler", async () => {
  const t = makeToolbox(products, empty);
  for (const d of toolDefinitions) {
    const r = await t.run(d.name, {});
    assert.doesNotMatch(r.content, /Unknown tool/, d.name);
  }
});

test("search returns sizes with variant ids and respects filters", async () => {
  const t = makeToolbox(products, empty);
  const r = parse(await t.run("search_products", { query: "mango", diet: "veg", limit: 3 }));
  assert.ok(r.products.length > 0 && r.products.length <= 3);
  assert.ok(r.products.every((p: { diet: string }) => p.diet === "veg"));
  assert.ok(r.products[0].sizes[0].variant_id);
});

test("bad filter values come back as errors, not crashes", async () => {
  const t = makeToolbox(products, empty);
  const r = await t.run("search_products", { category: "shoes" });
  assert.equal(r.isError, true);
  assert.match(r.content, /category must be one of/);
});

test("add_to_cart updates the working cart and emits one action per variant", async () => {
  const t = makeToolbox(products, empty);
  const v = products[0].variants[0].id;
  await t.run("add_to_cart", { variant_id: v, qty: 2 });
  const r = parse(await t.run("add_to_cart", { variant_id: v }));
  assert.equal(r.now_in_cart, 3);
  assert.equal(r.cart.items[0].qty, 3);
  assert.deepEqual(t.actions, [{ type: "cart_set", variantId: v, qty: 3 }]);
});

test("add_to_cart caps at stock and refuses sold-out sizes", async () => {
  const limited = structuredClone(products);
  limited[0].variants[0].stock = 2;
  limited[1].variants[0].inStock = false;
  const t = makeToolbox(limited, empty);
  const r = parse(await t.run("add_to_cart", { variant_id: limited[0].variants[0].id, qty: 5 }));
  assert.equal(r.now_in_cart, 2);
  assert.ok(r.limited);
  assert.equal((await t.run("add_to_cart", { variant_id: limited[1].variants[0].id })).isError, true);
});

test("set_cart_quantity 0 removes; unknown items are rejected", async () => {
  const v = products[0].variants[0].id;
  const t = makeToolbox(products, { items: [{ variantId: v, qty: 1 }], coupon: "" });
  assert.equal((await t.run("set_cart_quantity", { variant_id: "nope", qty: 1 })).isError, true);
  const r = parse(await t.run("set_cart_quantity", { variant_id: v, qty: 0 }));
  assert.equal(r.cart.empty, true);
  assert.deepEqual(t.actions.at(-1), { type: "cart_set", variantId: v, qty: 0 });
});

test("coupons: valid code applies, invalid lists offers", async () => {
  const t = makeToolbox(products, { items: [{ variantId: products[0].variants[0].id, qty: 3 }], coupon: "" });
  const ok = parse(await t.run("apply_coupon", { code: "anna10" }));
  assert.equal(ok.applied, "ANNA10");
  assert.ok(ok.cart.coupon.saves > 0);
  const bad = await t.run("apply_coupon", { code: "FREEFOOD" });
  assert.equal(bad.isError, true);
  assert.match(bad.content, /ANNA10/);
});

test("fresh food only delivers within the kitchen's city", async () => {
  const fresh = products.find((p) => deliveryMode(p) === "local");
  assert.ok(fresh, "fixtures include a fresh product");
  const t = makeToolbox(products, empty);
  const home = parse(await t.run("check_delivery", { pincode: fresh!.brand!.pincode, product_slug: fresh!.slug }));
  assert.equal(home.items[0].deliverable, true);
  const far = fresh!.brand!.pincode.startsWith("1") ? "600001" : "110001";
  const away = parse(await t.run("check_delivery", { pincode: far, product_slug: fresh!.slug }));
  assert.equal(away.items[0].deliverable, false);
  assert.equal((await t.run("check_delivery", { pincode: "12" })).isError, true);
});

test("checkout needs a non-empty cart; unknown cart items from the browser are dropped", async () => {
  const t = makeToolbox(products, { items: [{ variantId: "gone", qty: 1 }], coupon: "BOGUS" });
  assert.equal(t.cart.items.length, 0);
  assert.equal(t.cart.coupon, "");
  assert.equal((await t.run("go_to_checkout", {})).isError, true);
});

test("track_order asks for a phone number before looking up a code", async () => {
  let called = false;
  const t = makeToolbox(products, empty, { lookupOrders: async () => { called = true; return {}; } });
  assert.equal((await t.run("track_order", { order_code: "AM123" })).isError, true);
  assert.equal(called, false);
  await t.run("track_order", { order_code: "am123", phone: "+91 98765 43210" });
  assert.equal(called, true);
});

test("voice mode: only search and add to cart, and no totals in results", async () => {
  const t = makeToolbox(products, empty, { voice: true, lookupOrders: async () => ({}) });
  for (const name of ["view_cart", "apply_coupon", "go_to_checkout", "track_order", "check_delivery", "set_cart_quantity"]) {
    const r = await t.run(name, { code: "ANNA10", pincode: "500001", variant_id: "1-0", qty: 1, order_code: "AM1", phone: "9876543210" });
    assert.equal(r.isError, true, name);
    assert.match(r.content, /Do you need more products?/, name);
  }
  assert.ok(!(await t.run("search_products", { query: "mango" })).isError);
  const added = parse(await t.run("add_to_cart", { variant_id: products[0].variants[0].id }));
  assert.equal(added.now_in_cart, 1);
  assert.equal(added.cart, undefined, "no cart totals in voice mode");
  assert.deepEqual(t.actions, [{ type: "cart_set", variantId: products[0].variants[0].id, qty: 1 }]);
});
