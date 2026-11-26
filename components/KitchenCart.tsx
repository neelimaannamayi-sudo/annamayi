"use client";

/* One kitchen's part of the cart: its items, a free-delivery nudge, the kitchen's extra
   discount, quick add-ons from the same kitchen, international packing and special instructions. */

import Link from "next/link";
import { BadgeCheck, Gift, Minus, PackageCheck, Plus, Trash2, Truck } from "lucide-react";
import { useCart, type CartLine } from "@/lib/cart.tsx";
import type { KitchenTotal } from "@/lib/cart-math.ts";
import { isAvailable, lowStock, maxQty } from "@/lib/data.ts";
import { inr } from "@/lib/format.ts";
import ProductThumb from "./ProductThumb.tsx";
import ParcelBadge from "./ParcelBadge.tsx";
import QuickAdd from "./QuickAdd.tsx";
import { DietMark } from "./bits.tsx";

export const NOTE_MAX = 300;

export default function KitchenCart({ k }: { k: KitchenTotal }) {
  const { lines, catalog, choices, setChoice, totals } = useCart();
  const mine = lines.filter((l) => l.chef === k.chef && l.qty > 0);
  const brand = mine[0]?.product.brand;
  if (!brand) return null;
  const parcels = totals.parcels.filter((p) => p.chef === k.chef);
  const choice = choices[k.chef] ?? {};

  // Quick add-ons: other things from this kitchen that aren't in the cart yet.
  const inCart = new Set(mine.map((l) => l.product.slug));
  const addOns = catalog
    .filter((p) => p.chef === k.chef && !inCart.has(p.slug) && p.variants.some(isAvailable))
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 4);

  return (
    <section className="overflow-hidden rounded-2xl border border-clay bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-clay px-5 py-4">
        <Link href={`/chef/${brand.slug}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-chilli">
          {brand.kitchen} {brand.verified && <BadgeCheck className="h-4 w-4 text-leaf" aria-label="Verified kitchen" />}
          <span className="font-normal text-muted">· {brand.city}</span>
        </Link>
        <span className="text-sm text-ink-soft">{k.packs} {k.packs === 1 ? "item" : "items"} · <b className="text-ink">{inr(k.subtotal)}</b></span>
      </header>

      {/* 1 + 5: free delivery and extra discount nudges (only for offers the kitchen has set up) */}
      {(k.terms.freeAbove != null || k.terms.extra || parcels.some((p) => p.mode === "local")) && (
      <div className="space-y-2 border-b border-clay bg-cream/40 px-5 py-3 text-sm">
        {parcels.some((p) => p.mode === "courier") && k.terms.freeAbove != null && (
          k.toFreeDelivery > 0 ? (
            <Nudge icon={<Truck className="h-4 w-4" />} done={false} progress={1 - k.toFreeDelivery / k.terms.freeAbove}>
              Add <b>{inr(k.toFreeDelivery)}</b> more from {brand.kitchen} for <b>FREE delivery</b>
            </Nudge>
          ) : (
            <Nudge icon={<Truck className="h-4 w-4" />} done>Free courier delivery from this kitchen</Nudge>
          )
        )}
        {parcels.some((p) => p.mode === "local") && (
          <p className="flex items-center gap-2 text-ink-soft"><Truck className="h-4 w-4 shrink-0" />Fresh items go by same-day rider; the rider fee is shown at checkout.</p>
        )}
        {k.terms.extra && (
          k.extraDiscount > 0 ? (
            <Nudge icon={<Gift className="h-4 w-4" />} done>Kitchen offer applied: <b>{k.terms.extra.pct}% off</b> (−{inr(k.extraDiscount)})</Nudge>
          ) : (
            <Nudge icon={<Gift className="h-4 w-4" />} done={false} progress={k.subtotal / k.terms.extra.above}>
              Add <b>{inr(k.toExtraDiscount)}</b> more to get an extra <b>{k.terms.extra.pct}% off</b> from this kitchen
            </Nudge>
          )
        )}
      </div>
      )}

      {parcels.map((p) => (
        <div key={p.key}>
          {parcels.length > 1 && <div className="px-5 pt-4"><ParcelBadge mode={p.mode} city={brand.city} /></div>}
          <ul className="divide-y divide-clay">
            {mine.filter((l) => l.mode === p.mode).map((l) => <LineRow key={l.variantId} l={l} />)}
          </ul>
        </div>
      ))}

      {/* 2: quick add-ons from the same kitchen */}
      {addOns.length > 0 && (
        <div className="border-t border-clay px-5 py-4">
          <p className="mb-3 text-sm font-semibold">Quick add-ons from {brand.kitchen}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {addOns.map((p) => {
              const v = p.variants.find(isAvailable)!;
              return (
                <li key={p.slug} className="flex flex-col rounded-xl border border-clay p-2">
                  <Link href={`/p/${p.slug}`} className="aspect-square overflow-hidden rounded-lg"><ProductThumb p={p} /></Link>
                  <Link href={`/p/${p.slug}`} className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold hover:text-chilli">{p.name}</Link>
                  <div className="mt-auto flex items-center justify-between gap-1 pt-2">
                    <span className="text-xs"><b className="text-[13px]">{inr(v.price)}</b> <span className="text-muted">· {v.label}</span></span>
                  </div>
                  <div className="mt-2 [&_button]:h-8 [&_button]:w-full [&_button]:justify-center"><QuickAdd variantId={v.id} /></div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 3 + 4: international packing and special instructions */}
      <div className="grid gap-4 border-t border-clay px-5 py-4">
        {k.terms.packPrice > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-clay p-3 hover:border-ink/30">
            <input
              type="checkbox"
              checked={!!choice.intlPacking}
              onChange={(e) => setChoice(k.chef, { intlPacking: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-chilli"
            />
            <span className="flex-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold"><PackageCheck className="h-4 w-4 text-chilli" /> International packing for all items</span>
              <span className="block text-muted">Vacuum-sealed and double-boxed for carrying abroad. {inr(k.terms.packPrice)} per pack × {k.packs} {k.packs === 1 ? "pack" : "packs"}.</span>
            </span>
            <span className="text-sm font-semibold">{choice.intlPacking ? inr(k.packing) : `+${inr(k.packs * k.terms.packPrice)}`}</span>
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Special instructions for {brand.kitchen} <span className="font-normal text-muted">(optional)</span></span>
          <textarea
            value={choice.note ?? ""}
            onChange={(e) => setChoice(k.chef, { note: e.target.value.slice(0, NOTE_MAX) })}
            rows={2}
            placeholder="E.g. less spicy please, gift wrap the laddoos, call before delivery"
            className="w-full rounded-lg border border-clay px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
          <span className="block text-right text-xs text-muted">{(choice.note ?? "").length}/{NOTE_MAX}</span>
        </label>
      </div>
    </section>
  );
}

function Nudge({ icon, done, progress, children }: { icon: React.ReactNode; done: boolean; progress?: number; children: React.ReactNode }) {
  return (
    <div className={done ? "text-leaf" : "text-ink"}>
      <p className="flex items-center gap-2">{<span className="shrink-0">{icon}</span>}<span>{children}</span></p>
      {!done && progress != null && (
        <div className="mt-1.5 ml-6 h-1.5 overflow-hidden rounded-full bg-clay">
          <div className="h-full rounded-full bg-turmeric" style={{ width: `${Math.min(100, Math.max(4, progress * 100))}%` }} />
        </div>
      )}
    </div>
  );
}

function LineRow({ l }: { l: CartLine }) {
  const { setQty, remove } = useCart();
  return (
    <li className="flex gap-4 p-5">
      <Link href={`/p/${l.product.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl"><ProductThumb p={l.product} /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/p/${l.product.slug}`} className="flex items-center gap-2 font-semibold hover:text-chilli"><DietMark diet={l.product.diet} />{l.product.name}</Link>
            <p className="text-sm text-muted">{l.variant.label}</p>
          </div>
          <p className="shrink-0 font-semibold">{inr(l.price * l.qty)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex h-9 items-center rounded-full border border-clay">
            <button aria-label="Decrease" onClick={() => setQty(l.variantId, l.qty - 1)} className="grid h-9 w-9 place-items-center rounded-l-full hover:bg-cream"><Minus className="h-3.5 w-3.5" /></button>
            <span className="w-7 text-center text-sm font-semibold tabular-nums">{l.qty}</span>
            <button aria-label="Increase" disabled={l.qty >= maxQty(l.variant)} onClick={() => setQty(l.variantId, l.qty + 1)} className="grid h-9 w-9 place-items-center rounded-r-full hover:bg-cream disabled:opacity-30"><Plus className="h-3.5 w-3.5" /></button>
          </div>
          {lowStock(l.variant) != null && <span className="text-xs font-semibold text-chilli">Only {lowStock(l.variant)} left</span>}
          <button onClick={() => remove(l.variantId)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-chilli"><Trash2 className="h-4 w-4" /> Remove</button>
        </div>
      </div>
    </li>
  );
}
