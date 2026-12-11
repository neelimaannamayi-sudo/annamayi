// The Annamayi kitchen and its launch range: six Andhra pickles and home-baked cookies.
// `npm run db:setup` adds whatever is missing. `npm run db:lineup` does the same on an existing database,
// and with `-- --retire-samples` also takes the old demo kitchens and their products off the shop.
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Product } from "../lib/data.ts";

type Query = (sql: string, params?: unknown[]) => Promise<unknown>;

export const HOUSE = {
  slug: "annamayi",
  kitchen: "Annamayi",
  owner: "Annamayi Foods",
  initials: "AN",
  // Change these to the kitchen's real address in the kitchen settings (or here, before the first setup).
  city: process.env.KITCHEN_CITY || "Vijayawada",
  region: "Andhra",
  pincode: process.env.KITCHEN_PINCODE || "520010",
  phone: process.env.KITCHEN_PHONE || "9000000000",
  speciality: "Andhra pickles & home-baked cookies",
  story:
    "Every jar is made the way it is in an Andhra home: vegetables cut by hand, spices roasted and pounded the same day, and cold-pressed oil poured over the top to seal it. Our cookies come out of the same kitchen, baked in small trays with real butter and no shortcuts.",
};

type Item = Omit<Product, "id" | "variants" | "brand" | "image" | "status" | "chef" | "rating" | "reviews" | "createdAt"> & { variants: [string, number, number][] };

const pickle = (p: Omit<Item, "category" | "region" | "diet" | "madeToOrder" | "dispatchDays" | "storage"> & { storage?: string }): Item => ({
  category: "pickles", region: "Andhra", diet: "veg", madeToOrder: false, dispatchDays: 1,
  storage: "Always use a dry spoon and keep the oil layer above the pickle. Refrigerate after opening in hot weather.", ...p,
});
const cookie = (p: Omit<Item, "category" | "region" | "diet" | "spice" | "madeToOrder" | "dispatchDays" | "storage" | "shelfLife">): Item => ({
  category: "cookies", region: "Andhra", diet: "veg", spice: 0, madeToOrder: true, dispatchDays: 2, shelfLife: "45 days",
  storage: "Keep in an airtight jar, away from moisture.", ...p,
});

export const lineup: Item[] = [
  pickle({ slug: "tomato-pickle", name: "Tomato Pickle", localName: "టమాటా పచ్చడి", spice: 2, variants: [["250 g", 199, 229], ["500 g", 379, 429]], shelfLife: "6 months", tags: ["no-preservatives", "cold-pressed-oil"], tone: "chilli",
    blurb: "Ripe country tomatoes cooked down slowly with tamarind and red chilli until thick and glossy, then finished with a mustard and garlic tadka. Tangy, a little sweet, and perfect with hot rice, dosa or chapati.",
    ingredients: "Tomato, cold-pressed groundnut oil, red chilli powder, tamarind, salt, garlic, mustard, fenugreek, cumin, turmeric, asafoetida, curry leaves." }),
  pickle({ slug: "usiri-pickle", name: "Usiri Pickle", localName: "ఉసిరికాయ పచ్చడి", spice: 2, variants: [["250 g", 219, 249], ["500 g", 419, 469]], shelfLife: "12 months", tags: ["no-preservatives", "cold-pressed-oil", "seasonal"], tone: "turmeric",
    blurb: "Whole Indian gooseberries (amla), steamed and soaked in a fiery mustard and fenugreek masala. Sour, sharp and full of vitamin C, the way grandmothers make it every winter.",
    ingredients: "Amla (Indian gooseberry), cold-pressed sesame oil, red chilli powder, salt, mustard, fenugreek, turmeric, garlic, asafoetida." }),
  pickle({ slug: "pandu-mirchi-pickle", name: "Pandu Mirchi Pickle", localName: "పండు మిర్చి పచ్చడి", spice: 3, variants: [["250 g", 229, 259], ["500 g", 439, 489]], shelfLife: "12 months", tags: ["no-preservatives", "cold-pressed-oil"], tone: "chilli",
    blurb: "Fresh ripe red chillies ground coarsely with tamarind, garlic and salt, the classic Guntur-style pandu mirapakaya pachadi. Bright red, very hot and deeply flavourful. A little goes a long way.",
    ingredients: "Ripe red chillies, tamarind, cold-pressed sesame oil, garlic, salt, mustard, fenugreek, turmeric, asafoetida." }),
  pickle({ slug: "gongura-pickle", name: "Gongura Pickle", localName: "గోంగూర పచ్చడి", spice: 3, variants: [["250 g", 209, 239], ["500 g", 399, 449]], shelfLife: "6 months", tags: ["no-preservatives", "cold-pressed-oil"], tone: "leaf",
    blurb: "Andhra's own sorrel leaves, sautéed until they collapse into a dark, tangy relish with red chilli and plenty of garlic. The pickle every Telugu home is proud of. Best with hot rice and a spoon of ghee.",
    ingredients: "Gongura (sorrel) leaves, cold-pressed groundnut oil, red chilli, garlic, salt, mustard, fenugreek, cumin, asafoetida." }),
  pickle({ slug: "pudina-pickle", name: "Pudina Pickle", localName: "పుదీనా పచ్చడి", spice: 2, variants: [["250 g", 199, 229], ["500 g", 379, 429]], shelfLife: "4 months", tags: ["no-preservatives", "cold-pressed-oil"], tone: "leaf",
    blurb: "Fresh mint leaves cooked with tamarind, green and red chilli and roasted spices into a fragrant, cooling-yet-spicy pickle. Lovely with curd rice, idli and parathas.",
    ingredients: "Mint (pudina) leaves, tamarind, cold-pressed groundnut oil, red chilli, green chilli, salt, garlic, mustard, urad dal, fenugreek, asafoetida." }),
  pickle({ slug: "allam-pickle", name: "Allam Pickle", localName: "అల్లం పచ్చడి", spice: 2, variants: [["250 g", 219, 249], ["500 g", 419, 469]], shelfLife: "6 months", tags: ["no-preservatives", "cold-pressed-oil"], tone: "turmeric",
    blurb: "Fresh ginger ground with tamarind, jaggery and red chilli: hot, sour and gently sweet all at once. The traditional partner for pesarattu and upma, and good for digestion too.",
    ingredients: "Ginger, tamarind, jaggery, cold-pressed groundnut oil, red chilli, salt, mustard, fenugreek, urad dal, asafoetida, curry leaves." }),
  cookie({ slug: "butter-cookies", name: "Butter Cookies", variants: [["200 g", 179, 199], ["400 g", 339, 379]], tags: ["eggless", "kid-friendly"], tone: "turmeric",
    blurb: "Crisp, melt-in-the-mouth cookies baked with real butter in small batches. Simple, golden and impossible to stop at one with evening chai.",
    ingredients: "Wheat flour (maida), butter (milk), sugar, milk solids, baking powder, vanilla, salt." }),
  cookie({ slug: "ragi-jaggery-cookies", name: "Ragi Jaggery Cookies", variants: [["200 g", 199, 229], ["400 g", 379, 429]], tags: ["eggless", "millet", "refined-sugar-free"], tone: "clay",
    blurb: "Finger millet and whole wheat sweetened with jaggery instead of refined sugar. Nutty, wholesome and a snack you can happily hand to the kids.",
    ingredients: "Ragi (finger millet) flour, whole wheat flour, jaggery, butter (milk), cardamom, baking powder, salt." }),
  cookie({ slug: "choco-chip-cookies", name: "Chocolate Chip Cookies", variants: [["200 g", 199, 229], ["400 g", 379, 429]], tags: ["eggless"], tone: "ink",
    blurb: "Buttery cookies loaded with dark chocolate chips, crisp at the edges and soft in the middle.",
    ingredients: "Wheat flour (maida), butter (milk), brown sugar, dark chocolate chips (sugar, cocoa solids, cocoa butter, emulsifier: soy lecithin), milk solids, baking soda, vanilla, salt." }),
  cookie({ slug: "oats-almond-cookies", name: "Oats Almond Cookies", variants: [["200 g", 209, 239], ["400 g", 399, 449]], tags: ["eggless"], tone: "turmeric",
    blurb: "Rolled oats, toasted almond slivers and a touch of honey in a hearty, crunchy cookie.",
    ingredients: "Rolled oats, whole wheat flour, butter (milk), almonds, brown sugar, honey, baking powder, cinnamon, salt." }),
];

/** Creates the Annamayi kitchen if needed and adds any launch product it doesn't have yet. Returns a log of what changed. */
export async function syncLineup(query: Query): Promise<string[]> {
  const log: string[] = [];
  const rows = async <T,>(sql: string, p: unknown[] = []) => ((await query(sql, p)) as [T[]])[0];

  let [brand] = await rows<{ id: number }>("SELECT id FROM brands WHERE slug = ?", [HOUSE.slug]);
  if (!brand) {
    const email = (process.env.KITCHEN_EMAIL || "kitchen@annamayi.local").toLowerCase();
    const pw = process.env.KITCHEN_PASSWORD || randomBytes(9).toString("base64url");
    let [user] = await rows<{ id: number }>("SELECT id FROM users WHERE email = ?", [email]);
    if (!user) {
      const r = (await query("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'brand')", [email, HOUSE.owner, await bcrypt.hash(pw, 11)])) as [{ insertId: number }];
      user = { id: r[0].insertId };
      log.push(`Annamayi kitchen sign-in: ${email}  password: ${process.env.KITCHEN_PASSWORD ? "(from KITCHEN_PASSWORD)" : `${pw}  (shown once)`}`);
    }
    const r = (await query(
      `INSERT INTO brands (user_id, slug, kitchen_name, owner_name, initials, city, region, pincode, phone, speciality, story, status, verified, rating, orders_count, since_year)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 1, 0, 0, ?)`,
      [user.id, HOUSE.slug, HOUSE.kitchen, HOUSE.owner, HOUSE.initials, HOUSE.city, HOUSE.region, HOUSE.pincode, HOUSE.phone, HOUSE.speciality, HOUSE.story, new Date().getFullYear()],
    )) as [{ insertId: number }];
    brand = { id: r[0].insertId };
    log.push("Created the Annamayi kitchen");
  }

  for (const p of lineup) {
    const [existing] = await rows<{ id: number; brand_id: number }>("SELECT id, brand_id FROM products WHERE slug = ?", [p.slug]);
    if (existing?.brand_id === brand.id) continue; // already ours: never overwrite edits made in the kitchen panel
    const values = [brand.id, p.category, p.name, p.localName ?? null, p.region, p.diet, p.spice, p.shelfLife, p.madeToOrder ? 1 : 0, p.dispatchDays, JSON.stringify(p.tags), p.blurb, p.ingredients, p.storage, p.tone];
    let id: number;
    if (existing) {
      // A demo product from the old sample data uses this address: it becomes Annamayi's.
      await query(
        `UPDATE products SET brand_id = ?, category_slug = ?, name = ?, local_name = ?, region = ?, diet = ?, spice = ?, shelf_life = ?, made_to_order = ?, dispatch_days = ?, tags = ?, blurb = ?, ingredients = ?, storage = ?, tone = ?, image_url = NULL, status = 'live' WHERE id = ?`,
        [...values, existing.id],
      );
      await query("DELETE FROM reviews WHERE product_id = ? AND is_sample = 1", [existing.id]);
      await query("DELETE FROM product_variants WHERE product_id = ?", [existing.id]);
      id = existing.id;
    } else {
      const r = (await query(
        `INSERT INTO products (brand_id, category_slug, slug, name, local_name, region, diet, spice, shelf_life, made_to_order, dispatch_days, tags, blurb, ingredients, storage, tone, status, rating, reviews_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', 0, 0)`,
        [values[0], values[1], p.slug, ...values.slice(2)],
      )) as [{ insertId: number }];
      id = r[0].insertId;
    }
    for (const [i, [label, price, mrp]] of p.variants.entries()) {
      await query("INSERT INTO product_variants (product_id, label, price, mrp, sort) VALUES (?, ?, ?, ?, ?)", [id, label, price, mrp, i]);
    }
    log.push(`Added ${p.name}`);
  }
  await query("UPDATE products SET rating = 0, reviews_count = 0 WHERE brand_id = ? AND id NOT IN (SELECT DISTINCT product_id FROM reviews)", [brand.id]);
  return log;
}

/** Takes the old demo kitchens (and so their products) off the shop. Their data stays, so an admin can bring them back. */
export async function retireSampleKitchens(query: Query): Promise<string[]> {
  const r = (await query(
    "UPDATE brands b JOIN users u ON u.id = b.user_id SET b.status = 'suspended', b.admin_note = 'Demo kitchen retired at launch' WHERE u.email LIKE '%@kitchens.annamayi.local' AND b.slug <> ? AND b.status <> 'suspended'",
    [HOUSE.slug],
  )) as [{ affectedRows: number }];
  return r[0].affectedRows ? [`Took ${r[0].affectedRows} demo kitchens off the shop`] : [];
}

// Run directly: npm run db:lineup [-- --retire-samples]
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/").replace(/^(?=[A-Za-z]:)/, "/")}`) {
  const mysql = (await import("mysql2/promise")).default;
  const { databaseUrl } = await import("../lib/db-url.ts");
  const url = databaseUrl();
  if (!url) { console.error("DATABASE_URL is missing (see .env.example)."); process.exit(1); }
  const db = await mysql.createConnection({ uri: url, charset: "utf8mb4" });
  const q: Query = (s, p) => db.query(s, p as never[]);
  const log = [...(await syncLineup(q)), ...(process.argv.includes("--retire-samples") ? await retireSampleKitchens(q) : [])];
  console.log(log.length ? log.map((l) => `✓ ${l}`).join("\n") : "• Annamayi range already up to date");
  await db.end();
}
