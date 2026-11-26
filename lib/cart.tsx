"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { maxQty, type Product, type Variant } from "./data.ts";
import { cartTotals, type KitchenChoice, type KitchenTermsInput, type LineInput } from "./cart-math.ts";
import { deliveryMode, variantWeightKg } from "./delivery.ts";

type Stored = { variantId: string; qty: number };
export type CartLine = LineInput & { product: Product; variant: Variant };

type Ctx = {
  lines: CartLine[];
  add: (variantId: string, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  coupon: string;
  setCoupon: (c: string) => void;
  totals: ReturnType<typeof cartTotals>;
  ready: boolean;
  lastAdded: { name: string; at: number } | null;
  quoted: Record<string, number>;
  setQuoted: (q: Record<string, number>) => void;
  /** Messages about items removed or reduced because the kitchen ran out. */
  stockNotices: string[];
  /** Per-kitchen choices: international packing and special instructions. Keyed by kitchen slug. */
  choices: Record<string, KitchenChoice>;
  setChoice: (chef: string, c: Partial<KitchenChoice>) => void;
  /** Every live product, for suggestions such as quick add-ons. */
  catalog: Product[];
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "annamayi.cart.v1";

/** `catalog` is every live product, passed down from the root layout (server) so the cart can price lines. */
export function CartProvider({ children, catalog }: { children: React.ReactNode; catalog: Product[] }) {
  const variantIndex = useMemo(() => {
    const m = new Map<string, { product: Product; variant: Variant }>();
    for (const p of catalog) for (const v of p.variants) m.set(v.id, { product: p, variant: v });
    return m;
  }, [catalog]);
  const [stored, setStored] = useState<Stored[]>([]);
  const [coupon, setCoupon] = useState("");
  const [choices, setChoices] = useState<Record<string, KitchenChoice>>({});
  const setChoice = useCallback((chef: string, c: Partial<KitchenChoice>) => setChoices((all) => ({ ...all, [chef]: { ...all[chef], ...c } })), []);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<Ctx["lastAdded"]>(null);
  const [quoted, setQuoted] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      if (Array.isArray(raw.items)) setStored(raw.items.filter((i: Stored) => variantIndex.has(i.variantId)));
      if (typeof raw.coupon === "string") setCoupon(raw.coupon);
      if (raw.choices && typeof raw.choices === "object") setChoices(raw.choices);
    } catch {}
    setReady(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ items: stored, coupon, choices }));
  }, [stored, coupon, choices, ready]);

  const add = useCallback((variantId: string, qty = 1) => {
    const hit = variantIndex.get(variantId);
    const cap = hit ? maxQty(hit.variant) : 0;
    if (!hit || cap === 0) return;
    setStored((s) => {
      const ex = s.find((x) => x.variantId === variantId);
      return ex ? s.map((x) => (x.variantId === variantId ? { ...x, qty: Math.min(x.qty + qty, cap) } : x)) : [...s, { variantId, qty: Math.min(qty, cap) }];
    });
    setLastAdded({ name: `${hit.product.name} · ${hit.variant.label}`, at: Date.now() });
  }, [variantIndex]);

  const setQty = useCallback((variantId: string, qty: number) => {
    const cap = maxQty(variantIndex.get(variantId)?.variant ?? { id: "", label: "", price: 0, mrp: 0 });
    setStored((s) => (qty <= 0 ? s.filter((x) => x.variantId !== variantId) : s.map((x) => (x.variantId === variantId ? { ...x, qty: Math.max(1, Math.min(qty, cap)) } : x))));
  }, [variantIndex]);

  // Kitchens can switch a size off or cap how many they can make at any time.
  // Keep saved carts within what's actually available and tell the customer.
  const [stockNotices, setNotices] = useState<string[]>([]);
  useEffect(() => {
    if (!ready) return;
    const notes: string[] = [];
    let changed = false;
    const next = stored.flatMap((s) => {
      const h = variantIndex.get(s.variantId);
      if (!h) return [s];
      const cap = maxQty(h.variant);
      const name = `${h.product.name} (${h.variant.label})`;
      if (cap === 0) { notes.push(`${name} is out of stock, so we took it out of your cart.`); changed = true; return []; }
      if (s.qty > cap) { notes.push(`Only ${cap} of ${name} left, so we changed your quantity to ${cap}.`); changed = true; return [{ ...s, qty: cap }]; }
      return [s];
    });
    if (!changed) return;
    setNotices((n) => [...n, ...notes]);
    setStored(next);
  }, [ready, stored, variantIndex]);

  const remove = useCallback((variantId: string) => setStored((s) => s.filter((x) => x.variantId !== variantId)), []);
  const clear = useCallback(() => { setStored([]); setCoupon(""); setChoices({}); }, []);

  const lines = useMemo<CartLine[]>(
    () =>
      stored.flatMap((s) => {
        const hit = variantIndex.get(s.variantId);
        if (!hit) return [];
        const { product, variant } = hit;
        return [{ variantId: s.variantId, productSlug: product.slug, chef: product.chef, mode: deliveryMode(product), weightKg: variantWeightKg(variant), price: variant.price, mrp: variant.mrp, qty: s.qty, product, variant }];
      }),
    [stored, variantIndex],
  );

  const terms = useMemo(() => {
    const t: Record<string, KitchenTermsInput> = {};
    for (const l of lines) if (l.product.brand?.terms) t[l.chef] = l.product.brand.terms;
    return t;
  }, [lines]);
  const totals = useMemo(() => cartTotals(lines, coupon, quoted, { terms, choices }), [lines, coupon, quoted, terms, choices]);

  return (
    <CartContext.Provider value={{ lines, add, setQty, remove, clear, coupon, setCoupon, totals, ready, lastAdded, quoted, setQuoted, stockNotices, choices, setChoice, catalog }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used inside <CartProvider>");
  return c;
}
