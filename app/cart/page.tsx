"use client";

import Link from "next/link";
import { Tag } from "lucide-react";
import { useState } from "react";
import { coupons, findCoupon } from "@/lib/cart-math.ts";
import KitchenCart from "@/components/KitchenCart.tsx";
import { useCart } from "@/lib/cart.tsx";
import Summary from "@/components/OrderSummary.tsx";

export default function CartPage() {
  const { lines, totals, coupon, setCoupon, ready, stockNotices } = useCart();
  const dropped = stockNotices.length > 0 && (
    <ul className="mb-6 space-y-1 rounded-lg bg-turmeric-soft px-4 py-3 text-sm">
      {stockNotices.map((n) => <li key={n}>{n}</li>)}
    </ul>
  );
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  if (!ready) return <div className="container-page min-h-[50vh] pt-10" />;

  if (!lines.length)
    return (
      <div className="container-page py-24 text-center">
        <div className="mx-auto max-w-xl text-left">{dropped}</div>
        <p className="eyebrow">Your cart</p>
        <h1 className="mt-3 text-4xl font-medium">Nothing in the tiffin yet.</h1>
        <p className="mt-3 text-muted">Start with something everyone loves: a jar of gongura pickle, or a pack of butter cookies.</p>
        <Link href="/search?sort=popular" className="mt-8 inline-flex h-12 items-center rounded-full bg-chilli px-6 font-semibold text-white">Browse best sellers</Link>
      </div>
    );

  const applyCode = () => {
    if (findCoupon(code)) { setCoupon(code.trim().toUpperCase()); setErr(""); setCode(""); }
    else setErr("That code isn't valid. Try ANNA10.");
  };

  return (
    <div className="container-page pt-10">
      <h1 className="text-4xl font-medium">Your cart <span className="font-sans text-xl font-normal text-muted">({totals.items})</span></h1>
      <div className="mt-6">{dropped}</div>
      <p className="mt-2 max-w-2xl text-muted">Each home kitchen packs and sends its own parcel, so offers, packing and instructions are set per kitchen below.</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {totals.kitchens.map((k) => <KitchenCart key={k.chef} k={k} />)}
        </div>

        <aside className="lg:sticky lg:top-44 lg:self-start">
          <div className="rounded-2xl border border-clay bg-white p-6">
            <h2 className="text-2xl font-medium">Order summary</h2>
            <Summary />
            <Link href="/checkout" className="mt-6 flex h-12 items-center justify-center rounded-full bg-chilli font-semibold text-white hover:bg-chilli-deep">Proceed to checkout</Link>
          </div>
          <div className="mt-4 rounded-2xl border border-dashed border-clay p-5">
            {coupon ? (
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><Tag className="h-4 w-4 text-leaf" /><b>{coupon}</b> applied</span>
                <button onClick={() => setCoupon("")} className="font-semibold text-chilli">Remove</button>
              </div>
            ) : (
              <>
                <label htmlFor="code" className="text-sm font-semibold">Have a coupon?</label>
                <div className="mt-2 flex gap-2">
                  <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code" className="h-10 flex-1 rounded-lg border border-clay px-3 text-sm uppercase focus:border-chilli focus:outline-none" />
                  <button onClick={applyCode} className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-paper">Apply</button>
                </div>
                {err && <p className="mt-2 text-sm text-chilli">{err}</p>}
                <ul className="mt-3 space-y-1 text-xs text-muted">{coupons.map((c) => <li key={c.code}><b className="text-ink">{c.code}</b> · {c.label}</li>)}</ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
