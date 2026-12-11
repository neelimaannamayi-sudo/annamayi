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
   npm run db:setup   # creates tables, an admin account, and the Annamayi kitchen with its pickles and cookies
   npm run dev        # http://localhost:3000
   ```
   `db:setup` prints the admin password and the sample kitchens' password once if you didn't set them in `.env.local`.

## What's on sale

Annamayi is a marketplace. It opens with its own kitchen, **Annamayi**, selling six Andhra pickles (tomato, usiri, pandu mirchi, gongura, pudina, allam) and cookies. Other kitchens register at `/brand/register` and go live once an admin approves them.

- Which categories are open is set by `live` in `categories` (`lib/data.ts`). The rest show as "Coming soon" and kitchens can't list products in them yet. Set `live: true` to open one.
- The launch range lives in `db/lineup.mts`. On an existing database, run `npm run db:lineup` to add anything missing (it never overwrites edits made in the kitchen panel). Add `-- --retire-samples` to take the old demo kitchens off the shop.
- Set `KITCHEN_EMAIL`, `KITCHEN_PASSWORD`, `KITCHEN_CITY`, `KITCHEN_PINCODE` and `KITCHEN_PHONE` before the first setup, or change them later in the kitchen's profile.
- All product pictures, banners and the logo are Annamayi's own artwork, drawn in code (`components/art/`). No images are loaded from other websites. A kitchen's uploaded photo replaces the drawing for that product.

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
| Packaged | DTDC courier | All India (pincodes DTDC serves) | DTDC rate card by zone and 500 g slab, plus COD charge; free above the kitchen's own threshold |
| Fresh | Hyperlocal rider (Borzo adapter; swap for Shadowfax, Porter or ONDC) | Same city as the kitchen | Rider rate |

**How a DTDC order flows**

1. **Checkout.** The customer enters a pincode. `lib/shipping/dtdc.ts` asks DTDC whether it serves that pincode (and COD there) and prices the parcel from the rate card in `lib/shipping/rates.ts`: the zone comes from the two pincodes (same city, same state, metro, rest of India, North-East/J&K/islands), the weight is billed in 500 g slabs, and COD adds the COD charge.
2. **Placing the order.** The server prices delivery again itself (`lib/orders.ts`); the amount the browser shows is never trusted. The delivery address and parcel weight are saved with the order.
3. **Kitchen, Orders page.** Accept → pack → **Book DTDC pickup**. That books the consignment with DTDC, saves the AWB and marks the order dispatched. **Print label** opens DTDC's 4×6 PDF label. A pickup can be cancelled until DTDC collects it.
4. **Tracking.** The kitchen's Orders page and the customer's account page refresh DTDC tracking when it's stale, and mark the order delivered when DTDC says so. The customer sees the AWB with a link to dtdc.in, and the assistant can answer "where's my order?".

DTDC has no public price API, so set `DTDC_RATES` and `DTDC_COD` to the figures on your DTDC contract (see `.env.example`). Until DTDC credentials are added, checkout still works on the rate card and kitchens see a note that booking turns on once DTDC is connected. Kitchens need a pickup address and state in **Profile** before they can book.

DTDC shares its full API document only with account holders. The request shapes here follow DTDC's customer-integration API as used by working integrations; set `DTDC_SANDBOX=1` and book one test shipment before going live, and check `DTDC_SERVICE_TYPE` and `DTDC_COMMODITY_ID` with your account manager.

Fresh food still uses a same-day city rider (`lib/shipping/borzo.ts`, or estimates from `lib/shipping/mock.ts` without a token).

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
2. Razorpay payments with marketplace split payouts, and booking Borzo riders for fresh food
3. Password reset by email or phone OTP
4. Admin tools for banners, coupons and refunds
