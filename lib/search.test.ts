import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtureProducts as products } from "./test-fixtures.ts";
import { searchProducts } from "./search.ts";

test("finds by name and ranks name matches first", () => {
  const r = searchProducts(products, { q: "mango" });
  assert.ok(r.length >= 2);
  assert.match(r[0].name, /Mango/);
});

test("finds by chef city", () => {
  assert.ok(searchProducts(products, { q: "kolkata" }).every((p) => p.chef === "didar-mishti"));
});

test("filters combine", () => {
  const r = searchProducts(products, { diet: ["veg"], category: ["pickles"], spice: [3] });
  assert.ok(r.length > 0);
  assert.ok(r.every((p) => p.diet === "veg" && p.category === "pickles" && p.spice === 3));
});

test("price sort ascending", () => {
  const r = searchProducts(products, {}, "price-asc");
  for (let i = 1; i < r.length; i++) assert.ok(Math.min(...r[i - 1].variants.map((v) => v.price)) <= Math.min(...r[i].variants.map((v) => v.price)));
});
