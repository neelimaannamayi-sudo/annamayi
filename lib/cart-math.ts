import { splitParcels, type DeliveryMode, type Parcel } from "./delivery.ts";

export type LineInput = { variantId: string; productSlug: string; chef: string; mode: DeliveryMode; weightKg: number; price: number; mrp: number; qty: number };


/**
 * One kitchen's cart offers. There are no site-wide defaults: an offer only exists when the
 * kitchen sets it up under Brand profile > Cart offers.
 */
export type KitchenTerms = {
  /** Courier delivery is free once this kitchen's items reach this value; null = no free delivery. */
  freeAbove: number | null;
  /** International packing price per pack; 0 = not offered. */
  packPrice: number;
  /** Extra discount: `pct`% off this kitchen's items once they reach `above`. */
  extra: { above: number; pct: number } | null;
};

export type KitchenTermsInput = { freeAbove?: number | null; packPrice?: number | null; discAbove?: number | null; discPct?: number | null };

export function kitchenTerms(t: KitchenTermsInput = {}): KitchenTerms {
  return {
    freeAbove: t.freeAbove ?? null,
    packPrice: t.packPrice ?? 0,
    extra: t.discAbove != null && t.discPct ? { above: t.discAbove, pct: t.discPct } : null,
  };
}

/** Per-kitchen choices the customer makes in the cart. */
export type KitchenChoice = { intlPacking?: boolean; note?: string };
/** Estimates shown before the customer enters a pincode. */
export const ESTIMATE = { courier: 49, local: 59 } as const;

export type Coupon = { code: string; label: string; apply: (subtotal: number) => number };

export const coupons: Coupon[] = [
  { code: "ANNA10", label: "10% off, up to ₹150", apply: (s) => Math.min(Math.round(s * 0.1), 150) },
  { code: "FIRSTBITE", label: "₹100 off orders above ₹600", apply: (s) => (s >= 600 ? 100 : 0) },
];

export const findCoupon = (code: string) => coupons.find((c) => c.code === code.trim().toUpperCase());

export type ParcelTotal = Parcel & { lines: LineInput[]; delivery: number; free: boolean; estimated: boolean };

/**
 * What the customer pays for one parcel's delivery.
 * `quoted` is the selected carrier's price for this parcel, if we have one.
 */
export function parcelFee(p: Pick<Parcel, "mode" | "value">, quoted?: number, freeAbove: number | null = null) {
  if (p.mode === "courier" && freeAbove != null && p.value >= freeAbove) return { fee: 0, free: true, estimated: false };
  if (quoted === undefined) return { fee: ESTIMATE[p.mode], free: false, estimated: true };
  return { fee: quoted, free: false, estimated: false };
}

export type KitchenTotal = {
  chef: string;
  terms: KitchenTerms;
  subtotal: number;
  /** Number of packs (units) from this kitchen, for international packing. */
  packs: number;
  intlPacking: boolean;
  packing: number;
  extraDiscount: number;
  /** ₹ more needed for free courier delivery (0 when already free or no courier parcel). */
  toFreeDelivery: number;
  /** ₹ more needed to unlock the extra discount (0 when unlocked or none offered). */
  toExtraDiscount: number;
  delivery: number;
};

export function cartTotals(
  lines: LineInput[],
  couponCode?: string,
  quoted: Record<string, number> = {},
  opts: { terms?: Record<string, KitchenTermsInput>; choices?: Record<string, KitchenChoice> } = {},
) {
  const termsOf = (chef: string) => kitchenTerms(opts.terms?.[chef]);
  const parcels: ParcelTotal[] = splitParcels(lines).map((p) => {
    const { fee, free, estimated } = parcelFee(p, quoted[p.key], termsOf(p.chef).freeAbove);
    return { ...p, lines: lines.filter((l) => l.qty > 0 && `${l.chef}:${l.mode}` === p.key), delivery: fee, free, estimated };
  });

  const kitchens: KitchenTotal[] = [...new Set(parcels.map((p) => p.chef))].map((chef) => {
    const terms = termsOf(chef);
    const mine = parcels.filter((p) => p.chef === chef);
    const subtotal = mine.reduce((s, p) => s + p.value, 0);
    const packs = mine.reduce((s, p) => s + p.items, 0);
    const intlPacking = !!opts.choices?.[chef]?.intlPacking && terms.packPrice > 0;
    const courier = mine.find((p) => p.mode === "courier");
    const extraOn = terms.extra && subtotal >= terms.extra.above;
    return {
      chef, terms, subtotal, packs, intlPacking,
      packing: intlPacking ? packs * terms.packPrice : 0,
      extraDiscount: extraOn ? Math.round((subtotal * terms.extra!.pct) / 100) : 0,
      toFreeDelivery: courier && !courier.free && terms.freeAbove != null ? Math.max(terms.freeAbove - courier.value, 0) : 0,
      toExtraDiscount: terms.extra && !extraOn ? terms.extra.above - subtotal : 0,
      delivery: mine.reduce((s, p) => s + p.delivery, 0),
    };
  });

  const subtotal = parcels.reduce((s, p) => s + p.value, 0);
  const mrpTotal = lines.reduce((s, l) => s + (l.qty > 0 ? l.mrp * l.qty : 0), 0);
  const delivery = parcels.reduce((s, p) => s + p.delivery, 0);
  const packing = kitchens.reduce((s, k) => s + k.packing, 0);
  const kitchenDiscount = kitchens.reduce((s, k) => s + k.extraDiscount, 0);
  const coupon = couponCode ? findCoupon(couponCode) : undefined;
  // Coupons apply to what's left after the kitchens' own discounts.
  const discount = coupon ? Math.min(coupon.apply(subtotal - kitchenDiscount), subtotal - kitchenDiscount) : 0;
  const items = lines.reduce((s, l) => s + Math.max(l.qty, 0), 0);
  return {
    parcels, kitchens, subtotal, mrpSavings: mrpTotal - subtotal, delivery, packing, kitchenDiscount, discount, items, coupon,
    estimated: parcels.some((p) => p.estimated),
    total: subtotal + delivery + packing - kitchenDiscount - discount,
  };
}
