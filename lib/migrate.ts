/* Small, idempotent schema upgrades for databases created by an older version of db/schema.sql.
   Used by `npm run db:setup` and run automatically once when the site first talks to MySQL. */

/** Bump when adding a step below, so a running dev server re-checks after a code change. */
export const SCHEMA_VERSION = 5;

import { defaultReviews } from "./reviews.ts";

type Query = (sql: string, params?: unknown[]) => Promise<unknown>;

async function hasColumn(query: Query, table: string, column: string) {
  const [rows] = (await query(
    "SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column],
  )) as [{ n: number }[]];
  return Number(rows[0].n) > 0;
}

/** Returns a list of what changed (empty when already up to date). */
export async function migrate(query: Query): Promise<string[]> {
  const done: string[] = [];

  // v2: sizes get an "in stock" switch plus an optional stock count (NULL = no limit).
  // Before this, `stock` held either a default of 50 or 1/0 from the in-stock switch, so it becomes the switch.
  if (!(await hasColumn(query, "product_variants", "in_stock"))) {
    await query("ALTER TABLE product_variants ADD COLUMN in_stock TINYINT(1) NOT NULL DEFAULT 1 AFTER mrp");
    await query("UPDATE product_variants SET in_stock = IF(stock > 0, 1, 0)");
    await query("ALTER TABLE product_variants MODIFY stock INT UNSIGNED NULL DEFAULT NULL");
    await query("UPDATE product_variants SET stock = NULL");
    done.push("Sizes now have an in-stock switch and an optional stock count");
  }
  // v3: kitchens set their own free-delivery amount, international packing price and extra discount.
  if (!(await hasColumn(query, "brands", "free_delivery_above"))) {
    await query(`ALTER TABLE brands
      ADD COLUMN free_delivery_above INT UNSIGNED NULL AFTER admin_note,
      ADD COLUMN intl_packing_price INT UNSIGNED NULL AFTER free_delivery_above,
      ADD COLUMN extra_discount_above INT UNSIGNED NULL AFTER intl_packing_price,
      ADD COLUMN extra_discount_pct TINYINT UNSIGNED NULL AFTER extra_discount_above`);
    done.push("Kitchens can set free delivery, international packing and extra discounts");
  }

  // v3: orders, one row per kitchen per checkout, with the customer's instructions for that kitchen.
  const [t] = (await query("SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'")) as [{ n: number }[]];
  if (!Number(t[0].n)) {
    await query(ORDERS_TABLE);
    done.push("Orders are now saved, with special instructions for each kitchen");
  }

  // v4: real reviews. Every existing product gets a few default reviews, then ratings come from the reviews table.
  const [rv] = (await query("SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reviews'")) as [{ n: number }[]];
  if (!Number(rv[0].n)) {
    await query(REVIEWS_TABLE);
    const n = await seedDefaultReviews(query);
    done.push(`Reviews are now real: ${n} default reviews added across existing products`);
  }

  // v5: kitchens mark orders shipped with a courier consignment number, and track delivery (DTDC).
  if (!(await hasColumn(query, "orders", "tracking_no"))) {
    await query(`ALTER TABLE orders
      ADD COLUMN courier VARCHAR(30) NULL AFTER status,
      ADD COLUMN tracking_no VARCHAR(30) NULL AFTER courier,
      ADD COLUMN tracking_status VARCHAR(160) NULL AFTER tracking_no,
      ADD COLUMN tracking_checked_at TIMESTAMP NULL AFTER tracking_status,
      ADD COLUMN shipped_at TIMESTAMP NULL AFTER tracking_checked_at,
      ADD COLUMN delivered_at TIMESTAMP NULL AFTER shipped_at,
      ADD INDEX brand_status (brand_id, status)`);
    done.push("Kitchens can mark orders shipped with a DTDC number and track delivery");
  }
  return done;
}

/** Adds default reviews to products that have none yet, then refreshes ratings. Returns how many were added. */
export async function seedDefaultReviews(query: Query): Promise<number> {
  const [products] = (await query(
    "SELECT p.id, p.slug, p.rating FROM products p WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.product_id = p.id)",
  )) as [{ id: number; slug: string; rating: number }[]];
  let added = 0;
  for (const p of products) {
    const rows = defaultReviews(p.slug, Number(p.rating) || 4.6).map((r) => [p.id, r.name, r.city, r.rating, r.title, r.body, r.daysAgo, r.daysAgo]);
    if (!rows.length) continue;
    await query(
      `INSERT INTO reviews (product_id, name, city, rating, title, body, is_sample, created_at, updated_at)
       VALUES ${rows.map(() => "(?, ?, ?, ?, ?, ?, 1, NOW() - INTERVAL ? DAY, NOW() - INTERVAL ? DAY)").join(", ")}`,
      rows.flat(),
    );
    added += rows.length;
  }
  await refreshRatings(query);
  return added;
}

/** Recomputes product and kitchen ratings from published reviews (all products, or the ones given). */
export async function refreshRatings(query: Query, productIds?: number[]) {
  const only = productIds?.length ? "WHERE p.id IN (?)" : "";
  await query(
    `UPDATE products p LEFT JOIN (
       SELECT product_id, ROUND(AVG(rating), 1) AS avg, COUNT(*) AS n FROM reviews WHERE status = 'published' GROUP BY product_id
     ) r ON r.product_id = p.id
     SET p.rating = COALESCE(r.avg, 0), p.reviews_count = COALESCE(r.n, 0) ${only}`,
    productIds?.length ? [productIds] : [],
  );
  await query(
    `UPDATE brands b LEFT JOIN (
       SELECT p.brand_id, ROUND(AVG(r.rating), 1) AS avg FROM reviews r JOIN products p ON p.id = r.product_id
        WHERE r.status = 'published' GROUP BY p.brand_id
     ) x ON x.brand_id = b.id
     SET b.rating = COALESCE(x.avg, 0)`,
  );
}

const REVIEWS_TABLE = `CREATE TABLE IF NOT EXISTS reviews (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NULL,                     -- NULL for default reviews
  order_id    INT UNSIGNED NULL,                     -- the order that makes it a verified purchase
  name        VARCHAR(80)  NOT NULL,
  city        VARCHAR(60)  NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  title       VARCHAR(80)  NULL,
  body        TEXT         NOT NULL,
  is_sample   TINYINT(1)   NOT NULL DEFAULT 0,       -- default review added by Annamayi, not by a customer
  status      ENUM('published','hidden') NOT NULL DEFAULT 'published',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY one_per_customer (product_id, user_id),
  INDEX (product_id, status, created_at), INDEX (status, created_at),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

const ORDERS_TABLE = `CREATE TABLE IF NOT EXISTS orders (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code       VARCHAR(20)  NOT NULL,            -- shared by every kitchen's part of one checkout
  brand_id         INT UNSIGNED NOT NULL,
  customer_id      INT UNSIGNED NULL,
  customer_name    VARCHAR(120) NOT NULL,
  phone            VARCHAR(15)  NOT NULL,
  address          TEXT         NOT NULL,
  pincode          CHAR(6)      NOT NULL,
  payment_method   VARCHAR(20)  NOT NULL,
  items            TEXT         NOT NULL,            -- JSON: [{variantId, name, label, price, qty}]
  subtotal         INT UNSIGNED NOT NULL,
  kitchen_discount INT UNSIGNED NOT NULL DEFAULT 0,
  intl_packing     TINYINT(1)   NOT NULL DEFAULT 0,
  packing_fee      INT UNSIGNED NOT NULL DEFAULT 0,
  delivery_fee     INT UNSIGNED NOT NULL DEFAULT 0,
  coupon_discount  INT UNSIGNED NOT NULL DEFAULT 0,
  total            INT UNSIGNED NOT NULL,
  instructions     VARCHAR(500) NULL,
  status           ENUM('new','accepted','dispatched','delivered','cancelled') NOT NULL DEFAULT 'new',
  courier          VARCHAR(30)  NULL,                 -- "DTDC"
  tracking_no      VARCHAR(30)  NULL,                 -- courier consignment number
  tracking_status  VARCHAR(160) NULL,                 -- last status from the courier's tracking API
  tracking_checked_at TIMESTAMP NULL,
  shipped_at       TIMESTAMP NULL,
  delivered_at     TIMESTAMP NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (order_code), INDEX (brand_id, created_at), INDEX brand_status (brand_id, status),
  CONSTRAINT fk_orders_brand FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;
