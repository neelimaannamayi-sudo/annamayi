/* Placing an order. Everything that affects money is recomputed here from the database
   (prices, kitchen terms, coupon); the browser's numbers are only used for display. */

import { randomBytes } from "node:crypto";
import { tx } from "./db.ts";
import { MAX_QTY } from "./data.ts";
import { findCoupon, kitchenTerms } from "./cart-math.ts";
import { deliveryMode, splitParcels, variantWeightKg } from "./delivery.ts";
import { dtdcPrice } from "./shipping/rates.ts";
import { providerFor } from "./shipping/index.ts";

export const NOTE_MAX = 300;

export type PlaceOrderInput = {
  customer: { name: string; phone: string; line1: string; line2?: string; city: string; state?: string; pincode: string };
  method: string;
  coupon?: string;
  items: { variantId: string | number; qty: number }[];
  /** Per kitchen (slug): customer's choices. Any delivery amount sent here is ignored: it's priced on the server. */
  kitchens?: Record<string, { intlPacking?: boolean; note?: string; delivery?: number }>;
};

export type StockProblem = { variantId: string; name: string; left: number };
export type PlaceOrderResult =
  | { ok: true; code: string; total: number; kitchens: { kitchen: string; total: number }[] }
  | { ok: false; status: number; error: string; problems?: StockProblem[] };

type Row = {
  id: number; label: string; price: number; in_stock: number; stock: number | null; name: string; live: number; shelf_life: string;
  brand_id: number; b_slug: string; b_kitchen: string; b_pincode: string;
  free_delivery_above: number | null; intl_packing_price: number | null; extra_discount_above: number | null; extra_discount_pct: number | null;
};

const METHODS = ["upi", "card", "netbanking", "cod"];
const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export async function placeOrder(input: PlaceOrderInput, customerId: number | null): Promise<PlaceOrderResult> {
  const c = input.customer ?? ({} as PlaceOrderInput["customer"]);
  const name = clean(c.name, 120), phone = clean(c.phone, 15), pincode = clean(c.pincode, 6);
  if (name.length < 2 || !/^[6-9]\d{9}$/.test(phone) || !/^[1-9]\d{5}$/.test(pincode) || clean(c.line1, 200).length < 5 || !clean(c.city, 80))
    return { ok: false, status: 400, error: "Please check your name, phone and address." };
  if (!METHODS.includes(input.method)) return { ok: false, status: 400, error: "Choose a payment method." };
  const address = [clean(c.line1, 200), clean(c.line2, 200), clean(c.city, 80), clean(c.state, 60), pincode].filter(Boolean).join(", ");
  const shipTo = { name, phone, line1: clean(c.line1, 200), line2: clean(c.line2, 200), city: clean(c.city, 80), state: clean(c.state, 60), pincode };

  const want = new Map<number, number>();
  for (const it of input.items ?? []) {
    const id = Number(it.variantId), qty = Math.floor(Number(it.qty));
    if (!Number.isInteger(id) || id <= 0 || !(qty >= 1 && qty <= MAX_QTY)) return { ok: false, status: 400, error: "Bad request." };
    want.set(id, (want.get(id) ?? 0) + qty);
  }
  if (!want.size || want.size > 100) return { ok: false, status: 400, error: "Your cart is empty." };

  return tx(async (t) => {
    const rows = await t.q<Row>(
      `SELECT v.id, v.label, v.price, v.in_stock, v.stock, p.name, p.shelf_life, (p.status = 'live' AND b.status = 'approved') AS live,
              b.id AS brand_id, b.slug AS b_slug, b.kitchen_name AS b_kitchen, b.pincode AS b_pincode,
              b.free_delivery_above, b.intl_packing_price, b.extra_discount_above, b.extra_discount_pct
         FROM product_variants v JOIN products p ON p.id = v.product_id JOIN brands b ON b.id = p.brand_id
        WHERE v.id IN (?) FOR UPDATE`,
      [[...want.keys()]],
    );
    const byId = new Map(rows.map((r) => [r.id, r]));

    // Stock: hold everything or nothing.
    const problems: StockProblem[] = [];
    for (const [id, qty] of want) {
      const r = byId.get(id);
      const left = !r || !r.live || !r.in_stock ? 0 : r.stock == null ? Infinity : r.stock;
      if (qty > left) problems.push({ variantId: String(id), name: r ? `${r.name} (${r.label})` : "An item", left: Number.isFinite(left) ? left : 0 });
    }
    if (problems.length) {
      const error = problems.map((p) => (p.left ? `Only ${p.left} of ${p.name} left.` : `${p.name} just went out of stock.`)).join(" ");
      return { ok: false as const, status: 409, error, problems };
    }

    // Group by kitchen and price everything from the database.
    const groups = new Map<number, { r: Row; items: { variantId: string; name: string; label: string; price: number; qty: number }[]; lines: Row[] }>();
    for (const [id, qty] of want) {
      const r = byId.get(id)!;
      const g = groups.get(r.brand_id) ?? { r, items: [], lines: [] };
      g.items.push({ variantId: String(id), name: r.name, label: r.label, price: r.price, qty });
      g.lines.push(r);
      groups.set(r.brand_id, g);
    }

    // Delivery, priced here: DTDC rate card for packaged food, the local rider's quote for fresh food.
    const cod = input.method === "cod";
    const shipping = new Map<number, { fee: number; weightKg: number }>();
    for (const [brandId, g] of groups) {
      const terms = kitchenTerms({ freeAbove: g.r.free_delivery_above });
      const parcels = splitParcels(g.lines.map((r) => ({ chef: g.r.b_slug, mode: deliveryMode({ shelfLife: r.shelf_life }), price: r.price, qty: want.get(r.id)!, weightKg: variantWeightKg(r) })));
      let fee = 0, weightKg = 0;
      for (const p of parcels) {
        weightKg += p.weightKg;
        if (p.mode === "courier") {
          if (terms.freeAbove == null || p.value < terms.freeAbove) fee += dtdcPrice({ from: g.r.b_pincode, to: pincode, weightKg: p.weightKg, value: p.value, cod }).total;
        } else {
          const opts = await providerFor("local").quote({ pickupPincode: g.r.b_pincode, dropPincode: pincode, weightKg: p.weightKg, declaredValue: p.value, cod }).catch(() => []);
          if (!opts.length) return { ok: false as const, status: 409, error: `Fresh food from ${g.r.b_kitchen} can't be delivered to ${pincode}. Remove it or change the address.` };
          fee += Math.min(...opts.map((o) => o.price));
        }
      }
      shipping.set(brandId, { fee, weightKg: Math.round(weightKg * 100) / 100 });
    }

    const parts = [...groups.values()].map(({ r, items }) => {
      const terms = kitchenTerms({ freeAbove: r.free_delivery_above, packPrice: r.intl_packing_price, discAbove: r.extra_discount_above, discPct: r.extra_discount_pct });
      const choice = input.kitchens?.[r.b_slug] ?? {};
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const packs = items.reduce((s, i) => s + i.qty, 0);
      const intl = !!choice.intlPacking && terms.packPrice > 0;
      const delivery = shipping.get(r.brand_id)!.fee;
      return {
        r, items, subtotal, intl,
        packing: intl ? packs * terms.packPrice : 0,
        extra: terms.extra && subtotal >= terms.extra.above ? Math.round((subtotal * terms.extra.pct) / 100) : 0,
        delivery,
        note: clean(choice.note, NOTE_MAX) || null,
        coupon: 0,
      };
    });

    // Coupon on what's left after kitchen offers, shared across kitchens by value.
    const coupon = input.coupon ? findCoupon(input.coupon) : undefined;
    const base = parts.reduce((s, p) => s + p.subtotal - p.extra, 0);
    const couponTotal = coupon ? Math.min(coupon.apply(base), base) : 0;
    let given = 0;
    parts.forEach((p, i) => {
      p.coupon = i === parts.length - 1 ? couponTotal - given : Math.round((couponTotal * (p.subtotal - p.extra)) / Math.max(base, 1));
      given += p.coupon;
    });

    for (const [id, qty] of want) if (byId.get(id)!.stock != null) await t.exec("UPDATE product_variants SET stock = stock - ? WHERE id = ?", [qty, id]);

    const code = "AM" + Date.now().toString(36).toUpperCase().slice(-6) + randomBytes(2).toString("hex").toUpperCase();
    const out: { kitchen: string; total: number }[] = [];
    for (const p of parts) {
      const total = p.subtotal - p.extra + p.packing + p.delivery - p.coupon;
      await t.exec(
        `INSERT INTO orders (order_code, brand_id, customer_id, customer_name, phone, address, ship_to, pincode, payment_method, items, weight_kg,
           subtotal, kitchen_discount, intl_packing, packing_fee, delivery_fee, coupon_discount, total, instructions)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, p.r.brand_id, customerId, name, phone, address, JSON.stringify(shipTo), pincode, input.method, JSON.stringify(p.items), shipping.get(p.r.brand_id)!.weightKg,
          p.subtotal, p.extra, p.intl ? 1 : 0, p.packing, p.delivery, p.coupon, total, p.note],
      );
      await t.exec("UPDATE brands SET orders_count = orders_count + 1 WHERE id = ?", [p.r.brand_id]);
      out.push({ kitchen: p.r.b_kitchen, total });
    }
    return { ok: true as const, code, total: out.reduce((s, k) => s + k.total, 0), kitchens: out };
  });
}
