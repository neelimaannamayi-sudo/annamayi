import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtureProducts as products } from "./test-fixtures.ts";
import { deliveryMode, sameCity, shelfDays, variantWeightKg } from "./delivery.ts";
import { mockHyperlocal, mockShiprocket } from "./shipping/mock.ts";

test("shelf life parsing", () => {
  assert.equal(shelfDays("Same day"), 0);
  assert.equal(shelfDays("4 days"), 4);
  assert.equal(shelfDays("6 months"), 180);
});

test("fresh food goes local, packaged goes by courier", () => {
  const mode = (slug: string) => deliveryMode(products.find((p) => p.slug === slug)!);
  assert.equal(mode("kacchi-gosht-biryani"), "local");
  assert.equal(mode("nolen-gur-sandesh"), "local");
  assert.equal(mode("avakaya-mango-pickle"), "courier");
  assert.equal(mode("atta-pinni"), "courier");
});

test("weights are sensible", () => {
  assert.ok(Math.abs(variantWeightKg({ label: "500 g" }) - 0.63) < 0.01);
  assert.ok(variantWeightKg({ label: "1 kg" }) > 1);
  assert.ok(variantWeightKg({ label: "Serves 4" }) > 1.5);
});

test("same city by pincode prefix", () => {
  assert.ok(sameCity("500002", "500034"));
  assert.ok(!sameCity("500002", "560034"));
});

test("mock couriers include Amazon Shipping; hyperlocal refuses other cities", async () => {
  const req = { pickupPincode: "520010", dropPincode: "560034", weightKg: 0.6, declaredValue: 440, cod: false };
  const c = await mockShiprocket.quote(req);
  assert.ok(c.some((o) => o.carrier === "Amazon Shipping"));
  assert.ok(c.every((o) => o.price > 0));
  assert.deepEqual(await mockHyperlocal.quote(req), []);
  const local = await mockHyperlocal.quote({ ...req, pickupPincode: "500002", dropPincode: "500034" });
  assert.ok(local.length > 0 && local[0].etaDays === 0);
});
