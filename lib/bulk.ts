/* Bulk product upload: CSV parsing and row validation.
   Pure functions, shared by the browser preview and the server import. */

import { liveCategories, regions, tagLabels } from "./data.ts";

/** Template columns. One row per size; rows with the same product name become one product. */
export const BULK_COLUMNS = [
  "name", "local_name", "category", "region", "diet", "spice", "shelf_life", "dispatch_days", "made_to_order",
  "tags", "description", "ingredients", "storage", "size", "price", "mrp", "in_stock", "stock",
] as const;
type Col = (typeof BULK_COLUMNS)[number];

export const BULK_MAX_ROWS = 1000;

export const BULK_HELP: Record<Col, string> = {
  name: "Product name. Repeat it on extra rows to add more sizes.",
  local_name: "Optional. Name in the local script, e.g. ఆవకాయ",
  category: liveCategories.map((c) => c.slug).join(", "),
  region: regions.join(", "),
  diet: "veg, egg or nonveg",
  spice: "0 = mild … 3 = fiery",
  shelf_life: 'e.g. "Same day", "5 days", "6 months"',
  dispatch_days: "Days to ship after order, 0–14",
  made_to_order: "yes or no",
  tags: "Optional, separated by ; e.g. no-preservatives; desi-ghee",
  description: "At least 20 characters",
  ingredients: "Comma-separated list",
  storage: "Optional storage note",
  size: 'e.g. "250 g", "1 kg", "Box of 12"',
  price: "Selling price in ₹",
  mrp: "Optional MRP in ₹ (same or higher than price)",
  in_stock: "yes or no (blank = yes). You can switch it any time from your products list.",
  stock: "Optional: how many you can make. Goes down with each order; blank = no limit.",
};

export const BULK_TEMPLATE_ROWS: string[][] = [
  ["Avakaya Mango Pickle", "ఆవకాయ", "pickles", "Andhra", "veg", "3", "6 months", "1", "no", "no-preservatives; cold-pressed-oil", "Raw mango, mustard and red chilli, sun-cured for a week in sesame oil.", "Raw mango, sesame oil, mustard, red chilli, salt, fenugreek", "Use a dry spoon. Keep away from moisture.", "250 g", "240", "280", "yes", "60"],
  ["Avakaya Mango Pickle", "", "", "", "", "", "", "", "", "", "", "", "", "500 g", "450", "520", "no", ""],
  ["Ragi Jaggery Cookies", "", "cookies", "Karnataka", "veg", "0", "45 days", "2", "yes", "millet; refined-sugar-free; eggless", "Finger millet cookies sweetened with jaggery. No refined sugar.", "Ragi flour, whole wheat flour, jaggery, butter, cardamom", "", "Box of 10", "320", "", "", ""],
];

export function templateCsv() {
  return "﻿" + [BULK_COLUMNS as readonly string[], ...BULK_TEMPLATE_ROWS].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

function csvCell(v: string) {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** RFC 4180-ish CSV parser (quotes, escaped quotes, CRLF, BOM). Detects ; as separator if the header uses it. */
export function parseCsv(text: string): string[][] {
  text = text.replace(/^﻿/, "");
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const sep = !firstLine.includes(",") && firstLine.includes(";") ? ";" : firstLine.includes("\t") && !firstLine.includes(",") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export type BulkVariant = { label: string; price: number; mrp: number; inStock: boolean; stock: number | null; row: number };
export type BulkProduct = {
  name: string; localName: string; category: string; region: string; diet: "veg" | "nonveg" | "egg";
  spice: number; shelfLife: string; dispatchDays: number; madeToOrder: boolean; tags: string[];
  blurb: string; ingredients: string; storage: string;
  variants: BulkVariant[];
  /** Spreadsheet row numbers (1 = header) that make up this product. */
  rows: number[];
  errors: string[];
};
export type BulkResult = { products: BulkProduct[]; fileErrors: string[] };

const norm = (s: string) => s.trim().toLowerCase().replace(/[\s_]+/g, " ");
const HEADER_ALIASES: Record<string, Col> = {
  "product name": "name", product: "name", "local name": "local_name", "shelf life": "shelf_life",
  "dispatch days": "dispatch_days", "made to order": "made_to_order", blurb: "description", weight: "size",
  variant: "size", "pack size": "size", "selling price": "price", "in stock": "in_stock", available: "in_stock", quantity: "stock", "can make": "stock", "stock count": "stock", limit: "stock",
};
const TAG_BY_LABEL = Object.fromEntries(Object.entries(tagLabels).map(([k, v]) => [norm(v), k]));

function money(s: string) {
  const n = Number(s.replace(/[₹,\s]|rs\.?/gi, ""));
  return Number.isFinite(n) ? Math.round(n) : NaN;
}

/** Turn parsed CSV rows into products, with every problem listed against its product. */
export function buildBulk(table: string[][], existingNames: string[] = []): BulkResult {
  const fileErrors: string[] = [];
  if (!table.length) return { products: [], fileErrors: ["The file is empty."] };

  const header = table[0].map((h) => {
    const n = norm(h);
    return (BULK_COLUMNS as readonly string[]).includes(n.replace(/ /g, "_")) ? (n.replace(/ /g, "_") as Col) : HEADER_ALIASES[n];
  });
  const idx = Object.fromEntries(BULK_COLUMNS.map((c) => [c, header.indexOf(c)])) as Record<Col, number>;
  const missing = (["name", "size", "price"] as Col[]).filter((c) => idx[c] < 0);
  if (missing.length) return { products: [], fileErrors: [`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Start from the template.`] };
  if (table.length - 1 > BULK_MAX_ROWS) return { products: [], fileErrors: [`Too many rows (${table.length - 1}). Upload at most ${BULK_MAX_ROWS} at a time.`] };

  const existing = new Set(existingNames.map(norm));
  const byName = new Map<string, BulkProduct>();
  const order: BulkProduct[] = [];

  for (let r = 1; r < table.length; r++) {
    const rowNo = r + 1;
    const get = (c: Col) => (idx[c] >= 0 ? (table[r][idx[c]] ?? "").trim() : "");
    const name = get("name");
    if (!name) { fileErrors.push(`Row ${rowNo}: no product name, row skipped.`); continue; }
    const key = norm(name);

    let p = byName.get(key);
    if (!p) {
      const errors: string[] = [];
      const catIn = norm(get("category"));
      const cat = liveCategories.find((c) => c.slug === catIn.replace(/ /g, "-") || norm(c.name) === catIn);
      if (!cat) errors.push(get("category") ? `"${get("category")}" isn't open yet. Use ${liveCategories.map((c) => c.slug).join(" or ")}.` : "Category is missing.");
      const region = regions.find((x) => norm(x) === norm(get("region")));
      if (!region) errors.push(get("region") ? `Unknown region "${get("region")}".` : "Region is missing.");
      const dietIn = norm(get("diet")).replace(/[- ]/g, "");
      const diet = (({ veg: "veg", vegetarian: "veg", egg: "egg", nonveg: "nonveg", nonvegetarian: "nonveg" }) as Record<string, BulkProduct["diet"]>)[dietIn || "veg"];
      if (!diet) errors.push(`Diet should be veg, egg or nonveg (got "${get("diet")}").`);
      const shelf = get("shelf_life");
      if (!/^\d+\s*(day|days|month|months)$|^same day$/i.test(shelf)) errors.push(shelf ? `Shelf life "${shelf}" should look like "5 days" or "6 months".` : "Shelf life is missing.");
      const spice = get("spice") === "" ? 0 : Number(get("spice"));
      if (!(Number.isInteger(spice) && spice >= 0 && spice <= 3)) errors.push("Spice should be 0, 1, 2 or 3.");
      const dispatch = get("dispatch_days") === "" ? 1 : Number(get("dispatch_days"));
      if (!(Number.isInteger(dispatch) && dispatch >= 0 && dispatch <= 14)) errors.push("Dispatch days should be 0 to 14.");
      const blurb = get("description");
      if (blurb.length < 20) errors.push("Description needs at least 20 characters.");
      const ingredients = get("ingredients");
      if (ingredients.length < 3) errors.push("Ingredients are missing.");
      if (name.length < 3 || name.length > 120) errors.push("Name should be 3 to 120 characters.");
      if (existing.has(key)) errors.push("You already have a product with this name. Edit it from your products list instead.");

      const tags: string[] = [];
      for (const t of get("tags").split(/[;|]/).map((x) => x.trim()).filter(Boolean)) {
        const k = t.toLowerCase() in tagLabels ? t.toLowerCase() : TAG_BY_LABEL[norm(t)];
        if (k) { if (!tags.includes(k)) tags.push(k); } else errors.push(`Unknown tag "${t}".`);
      }
      const madeToOrder = /^(y|yes|true|1)$/i.test(get("made_to_order"));
      if (madeToOrder && !tags.includes("made-to-order")) tags.push("made-to-order");

      p = {
        name, localName: get("local_name"), category: cat?.slug ?? "", region: region ?? "", diet: diet ?? "veg",
        spice: Number.isFinite(spice) ? spice : 0, shelfLife: shelf, dispatchDays: Number.isFinite(dispatch) ? dispatch : 1,
        madeToOrder, tags, blurb, ingredients, storage: get("storage"), variants: [], rows: [], errors,
      };
      byName.set(key, p);
      order.push(p);
    }

    p.rows.push(rowNo);
    const label = get("size");
    const price = money(get("price"));
    const mrp = get("mrp") ? money(get("mrp")) : price;
    const inRaw = get("in_stock").toLowerCase();
    const inStock = inRaw === "" || /^(y|yes|true|1|in stock|available)$/.test(inRaw) ? true : /^(n|no|false|0|out|out of stock|paused)$/.test(inRaw) ? false : null;
    // Optional count of how many can be made; blank = no limit.
    const countRaw = get("stock").replace(/,/g, "");
    const count = countRaw === "" ? null : /^\d+$/.test(countRaw) && Number(countRaw) <= 100000 ? Number(countRaw) : NaN;
    if (!label) p.errors.push(`Row ${rowNo}: size is missing.`);
    else if (p.variants.some((v) => norm(v.label) === norm(label))) p.errors.push(`Row ${rowNo}: size "${label}" is listed twice.`);
    if (!(price >= 10 && price <= 100000)) p.errors.push(`Row ${rowNo}: price should be between ₹10 and ₹1,00,000.`);
    else if (!(mrp >= price)) p.errors.push(`Row ${rowNo}: MRP can't be below the price.`);
    if (inStock === null) p.errors.push(`Row ${rowNo}: in_stock should be yes or no.`);
    if (Number.isNaN(count)) p.errors.push(`Row ${rowNo}: stock should be a whole number, or blank for no limit.`);
    if (label) p.variants.push({ label: label.slice(0, 40), price, mrp: Number.isFinite(mrp) ? mrp : price, inStock: inStock !== false, stock: Number.isNaN(count) ? null : count, row: rowNo });
  }

  for (const p of order) if (p.variants.length > 8) p.errors.push("At most 8 sizes per product.");
  return { products: order, fileErrors };
}
