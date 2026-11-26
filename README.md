# Annamayi

A marketplace for home-made food: pickles, podis, sweets, snacks, fresh meals and festive boxes, cooked by verified home chefs.

The shop runs on **MySQL**, with separate sign-ins for customers, kitchens (brands) and admins.

## Run it

You need Node.js 22.9 or newer (22 LTS recommended) and MySQL 8 (or MariaDB 10.6+).

1. Create a database (in MySQL Workbench or the `mysql` command line):
   ```sql
   CREATE DATABASE annamayi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, for example
   `mysql://root:yourpassword@localhost:3306/annamayi`. Avoid `#` in passwords in this file, or wrap the value in quotes.
3. Install and set up:
   ```bash
   npm install
   npm run db:setup   # creates tables, an admin account, and 10 sample kitchens with 39 products
   npm run dev        # http://localhost:3000
   ```
   `db:setup` prints the admin password and the sample kitchens' password once if you didn't set them in `.env.local`.

## Sign-ins

| Who | Sign in | Register | Dashboard |
| --- | --- | --- | --- |
| Customer | `/login` | `/register` | `/account` |
| Kitchen (brand) | `/brand/login` | `/brand/register` | `/brand` |
| Admin | `/admin/login` | created by `db:setup` | `/admin` |

Passwords are hashed with bcrypt. Sessions are random tokens in an httpOnly cookie; only their SHA-256 hash is stored in the `sessions` table.

**How a kitchen goes live:** a cook registers at `/brand/register` (status *pending*), adds products with photos, sizes, prices and stock (each *in review*). An admin approves the kitchen and its products at `/admin`, and can mark the kitchen *verified* (green tick). Only approved kitchens' live products appear in the shop. Admins can also reject with a note the cook sees, suspend a kitchen, or unpublish a product.

Product photos are saved in `public/assets/uploads/` and served from `/uploads/...`. Move these to S3 or Cloudflare R2 before going to production.

Other scripts:

```bash
npm run build && npm start   # production build
npm test                     # unit tests for cart maths and search
```

## What's in it

| Page | Path |
| --- | --- |
| Home (hero, categories, seasonal row, kitchens, top rated, regions) | `/` |
| Category with filters | `/c/pickles`, `/c/sweets`, … |
| Search with filters and sort | `/search?q=mango` |
| Product detail (sizes, pincode check, reviews, chef card, JSON-LD) | `/p/avakaya-mango-pickle` |
| Chef / kitchen page | `/chef/lakshmi-vantillu` |
| Cart (grouped per kitchen, delivery per parcel, coupons) | `/cart` |
| Checkout (address, payment choice, demo order) | `/checkout` |
| Order confirmation with tracking steps | `/order-confirmed` |
| Become a home chef | `/become-a-chef` |

Try coupons `ANNA10` (10% off, up to ₹150) and `FIRSTBITE` (₹100 off above ₹600).

## Delivery

Every product is either **packaged** (shelf life over 7 days: pickles, podis, snacks, most sweets) or **fresh** (biryani, meals, sandesh, cakes). The cart splits an order into one parcel per kitchen and type, and checkout asks for a delivery option per parcel once a pincode is entered.

| Type | Partner | Where | Price to customer |
| --- | --- | --- | --- |
| Packaged | Shiprocket (Amazon Shipping, Delhivery, Blue Dart, Xpressbees…) | All India | Courier rate, free when that kitchen's packaged order is ₹499+ |
| Fresh | Hyperlocal rider (Borzo adapter; swap for Shadowfax, Porter or ONDC) | Same city as the kitchen | Rider rate |

Without API keys the app uses mock quotes (`lib/shipping/mock.ts`). For live rates, copy `.env.example` to `.env.local` and add your Shiprocket API user and Borzo token. The adapters are `lib/shipping/shiprocket.ts` and `lib/shipping/borzo.ts`; they haven't been run against live accounts yet, so check the first responses. Booking a shipment after payment (Shiprocket "create order" and AWB, Borzo "create order") is the next step.

### Delivery location on a map

Shoppers set "Deliver to" from the header (or "Pick on map" at checkout). With a Google Maps key they search a place, use their current location, or drag the map under the pin; the address, city, state and pincode fill in from Google. Without a key they type their pincode and area instead. The choice is saved in the browser and pre-fills checkout and the pincode check on product pages.

To turn the map on: in Google Cloud console enable **Maps JavaScript API**, **Places API (New)** and **Geocoding API** (billing must be on; Google's monthly free usage covers a small shop), create an API key restricted to your site's address, put it in `.env.local` as `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...`, and restart `npm run dev`.

## Design

- **Type:** Segoe UI (built into Windows, as on mirchi.com), with Roboto as the fallback on other systems.
- **Colour:** warm paper background, chilli red, turmeric, curry-leaf green, plum and clay. The tokens are in `app/globals.css`.
- **Product art:** products without an uploaded photo get illustrated "packaging" (a jar, tin, handi, pouch or gift box with a paper label) from `components/ProductArt.tsx`.

## Structure

```
db/schema.sql   MySQL tables
db/setup.mts    creates tables, admin and sample data (npm run db:setup)
lib/db.ts       MySQL connection pool
lib/catalog.ts  product and kitchen queries
lib/auth/       sessions, sign-in and registration
lib/brand-actions.ts, lib/admin-actions.ts   dashboard actions
app/            routes (App Router)
components/     Header, Footer, ProductCard, ProductArt, Catalog (filters), BuyBox, …
lib/data.ts     shared types, categories, regions, labels
lib/search.ts   search scoring, filters and sorting (tested)
lib/cart-math.ts  per-kitchen split, delivery and coupons (tested)
lib/cart.tsx    cart state (localStorage)
```

## Next milestones

1. Save orders to the database, with order history for customers and an orders screen for kitchens
2. Razorpay payments with marketplace split payouts, and booking Shiprocket/Borzo pickups
3. Password reset by email or phone OTP
4. Admin tools for banners, coupons and refunds
