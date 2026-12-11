import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBulk, parseCsv, templateCsv } from "./bulk.ts";

test("template parses cleanly and groups sizes under one product", () => {
  const { products, fileErrors } = buildBulk(parseCsv(templateCsv()));
  assert.deepEqual(fileErrors, []);
  assert.equal(products.length, 2);
  assert.deepEqual(products[0].variants.map((v) => v.label), ["250 g", "500 g"]);
  assert.deepEqual(products[0].errors, []);
  assert.deepEqual(products[0].variants.map((v) => [v.inStock, v.stock]), [[true, 60], [false, null]]);
  assert.deepEqual([products[1].variants[0].inStock, products[1].variants[0].stock], [true, null]); // blanks = in stock, no limit
  assert.ok(products[1].tags.includes("made-to-order"));
});

test("quoted cells, commas and escaped quotes", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\n'), [["a", "b"], ["x, y", 'say "hi"']]);
});

test("row errors are reported against the product", () => {
  const csv = "name,category,region,shelf_life,description,ingredients,size,price,mrp\nBad Pickle,pickles,Mars,forever,too short,salt,250 g,5,4\n";
  const [p] = buildBulk(parseCsv(csv)).products;
  assert.ok(p.errors.some((e) => e.includes("region")));
  assert.ok(p.errors.some((e) => e.includes("Shelf life")));
  assert.ok(p.errors.some((e) => e.includes("Description")));
  assert.ok(p.errors.some((e) => e.includes("price")));
});

test("missing required columns and duplicates of existing products", () => {
  assert.match(buildBulk(parseCsv("name,price\nX,100\n")).fileErrors[0], /Missing column/);
  const csv = "name,category,region,shelf_life,description,ingredients,size,price\nRagi Cookies,Cookies,karnataka,45 days,Finger millet cookies sweetened with jaggery,ragi,200 g,200\n";
  const [p] = buildBulk(parseCsv(csv), ["ragi cookies"]).products;
  assert.equal(p.category, "cookies");
  assert.ok(p.errors.some((e) => e.includes("already have")));
});

test("categories that are coming soon can't be uploaded to yet", () => {
  const csv = "name,category,region,shelf_life,description,ingredients,size,price\nRagi Laddu,Millets & Health,karnataka,20 days,Finger millet roasted in ghee with jaggery,ragi,Box,300\n";
  const [p] = buildBulk(parseCsv(csv)).products;
  assert.ok(p.errors.some((e) => e.includes("isn't open yet")));
});

test("stock count column: number, blank or invalid", () => {
  const ok = buildBulk(parseCsv('name,category,region,shelf_life,description,ingredients,size,price,in_stock,stock\nA Pickle,pickles,Andhra,3 months,Long enough description here.,salt,250 g,200,yes,"1,000"\n')).products[0];
  assert.equal(ok.variants[0].stock, 1000);
  const neg = buildBulk(parseCsv("name,category,region,shelf_life,description,ingredients,size,price,in_stock,stock\nA Pickle,pickles,Andhra,3 months,Long enough description here.,salt,250 g,200,maybe,-4\n")).products[0];
  assert.ok(neg.errors.some((e) => e.includes("in_stock")));
  assert.ok(neg.errors.some((e) => e.includes("stock should be")));
});
