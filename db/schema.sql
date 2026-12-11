-- Annamayi schema (MySQL 8 / MariaDB 10.6+). Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(191) NOT NULL UNIQUE,
  phone         VARCHAR(15)  NULL,
  name          VARCHAR(120) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('customer','brand','admin') NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id          CHAR(64) PRIMARY KEY,           -- sha256 of the cookie token
  user_id     INT UNSIGNED NOT NULL,
  expires_at  DATETIME NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS brands (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL UNIQUE,
  slug          VARCHAR(120) NOT NULL UNIQUE,
  kitchen_name  VARCHAR(120) NOT NULL,
  owner_name    VARCHAR(120) NOT NULL,
  initials      VARCHAR(4)   NOT NULL,
  city          VARCHAR(80)  NOT NULL,
  region        VARCHAR(40)  NOT NULL,
  pincode       CHAR(6)      NOT NULL,
  address_line  VARCHAR(200) NULL,            -- pickup address for the courier
  state         VARCHAR(60)  NULL,
  phone         VARCHAR(15)  NOT NULL,
  fssai_number  VARCHAR(20)  NULL,
  speciality    VARCHAR(160) NOT NULL DEFAULT '',
  story         TEXT         NULL,
  status        ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  verified      TINYINT(1)   NOT NULL DEFAULT 0,
  rating        DECIMAL(2,1) NOT NULL DEFAULT 0,
  orders_count  INT UNSIGNED NOT NULL DEFAULT 0,
  since_year    SMALLINT     NOT NULL,
  admin_note    VARCHAR(255) NULL,
  -- Kitchen's own cart terms (NULL = site default)
  free_delivery_above INT UNSIGNED NULL,
  intl_packing_price  INT UNSIGNED NULL,   -- per pack; 0 = not offered
  extra_discount_above INT UNSIGNED NULL,
  extra_discount_pct   TINYINT UNSIGNED NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_brands_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  brand_id      INT UNSIGNED NOT NULL,
  category_slug VARCHAR(40)  NOT NULL,
  slug          VARCHAR(160) NOT NULL UNIQUE,
  name          VARCHAR(120) NOT NULL,
  local_name    VARCHAR(80)  NULL,
  region        VARCHAR(40)  NOT NULL,
  diet          ENUM('veg','nonveg','egg') NOT NULL DEFAULT 'veg',
  spice         TINYINT      NOT NULL DEFAULT 0,
  shelf_life    VARCHAR(30)  NOT NULL,
  made_to_order TINYINT(1)   NOT NULL DEFAULT 0,
  dispatch_days TINYINT      NOT NULL DEFAULT 1,
  tags          TEXT         NULL,            -- JSON array of tag keys
  blurb         TEXT         NOT NULL,
  ingredients   TEXT         NOT NULL,
  storage       TEXT         NULL,
  tone          VARCHAR(12)  NOT NULL DEFAULT 'chilli',
  image_url     VARCHAR(255) NULL,
  status        ENUM('draft','pending','live','rejected') NOT NULL DEFAULT 'pending',
  rating        DECIMAL(2,1) NOT NULL DEFAULT 0,
  reviews_count INT UNSIGNED NOT NULL DEFAULT 0,
  admin_note    VARCHAR(255) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (brand_id), INDEX (category_slug), INDEX (status),
  CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_variants (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  label       VARCHAR(40)  NOT NULL,
  price       INT UNSIGNED NOT NULL,
  mrp         INT UNSIGNED NOT NULL,
  in_stock    TINYINT(1)   NOT NULL DEFAULT 1,     -- kitchen's on/off switch
  stock       INT UNSIGNED NULL DEFAULT NULL,      -- optional: how many can be sold; NULL = no limit
  sort        TINYINT      NOT NULL DEFAULT 0,
  INDEX (product_id),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code       VARCHAR(20)  NOT NULL,            -- shared by every kitchen's part of one checkout
  brand_id         INT UNSIGNED NOT NULL,
  customer_id      INT UNSIGNED NULL,
  customer_name    VARCHAR(120) NOT NULL,
  phone            VARCHAR(15)  NOT NULL,
  address          TEXT         NOT NULL,
  ship_to          TEXT         NULL,             -- JSON: {name, phone, line1, line2, city, state, pincode}
  pincode          CHAR(6)      NOT NULL,
  payment_method   VARCHAR(20)  NOT NULL,
  items            TEXT         NOT NULL,            -- JSON: [{variantId, name, label, price, qty}]
  weight_kg        DECIMAL(6,2) NULL,                -- packed parcel weight, for the courier
  subtotal         INT UNSIGNED NOT NULL,
  kitchen_discount INT UNSIGNED NOT NULL DEFAULT 0,
  intl_packing     TINYINT(1)   NOT NULL DEFAULT 0,
  packing_fee      INT UNSIGNED NOT NULL DEFAULT 0,
  delivery_fee     INT UNSIGNED NOT NULL DEFAULT 0,
  coupon_discount  INT UNSIGNED NOT NULL DEFAULT 0,
  total            INT UNSIGNED NOT NULL,
  instructions     VARCHAR(500) NULL,
  status           ENUM('new','accepted','dispatched','delivered','cancelled') NOT NULL DEFAULT 'new',
  courier          VARCHAR(20)  NULL,                -- 'dtdc' once booked
  awb              VARCHAR(40)  NULL,                -- courier waybill number
  tracking_status  VARCHAR(160) NULL,
  tracking_events  TEXT         NULL,                -- JSON: [{at, action, place}]
  tracked_at       TIMESTAMP    NULL,
  dispatched_at    TIMESTAMP    NULL,
  delivered_at     TIMESTAMP    NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (order_code), INDEX (brand_id, created_at), INDEX awb (awb), INDEX brand_status (brand_id, status),
  CONSTRAINT fk_orders_brand FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
