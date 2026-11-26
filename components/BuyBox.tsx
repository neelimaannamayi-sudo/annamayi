"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Minus, Plus, Truck, ShieldCheck } from "lucide-react";
import { discountPct, isAvailable, lowStock, maxQty, type Product } from "@/lib/data.ts";
import { inr, dispatchText } from "@/lib/format.ts";
import { useCart } from "@/lib/cart.tsx";
import { useLocation } from "@/lib/location.tsx";
import { deliveryMode, isPincode, variantWeightKg } from "@/lib/delivery.ts";
import type { QuoteResponse } from "@/app/api/shipping/quote/route.ts";

export default function BuyBox({ p }: { p: Product }) {
  const [vid, setVid] = useState((p.variants.find(isAvailable) ?? p.variants[0]).id);
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const { add } = useCart();
  const { location } = useLocation();
  useEffect(() => { if (location?.pincode) { setPin(location.pincode); setPinMsg(null); } }, [location?.pincode]);
  const router = useRouter();
  const v = p.variants.find((x) => x.id === vid)!;
  const off = discountPct(v);
  const out = !isAvailable(v);
  const cap = maxQty(v);
  const few = lowStock(v);
  useEffect(() => setQty((q) => Math.max(1, Math.min(q, cap || 1))), [cap]);

  const mode = deliveryMode(p);
  const freeAbove = p.brand?.terms?.freeAbove ?? null;
  const checkPin = async () => {
    if (!isPincode(pin)) return setPinMsg("Enter a 6-digit pincode.");
    setPinMsg("Checking…");
    try {
      const res = await fetch("/api/shipping/quote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: pin, parcels: [{ key: "x", chef: p.chef, mode, weightKg: variantWeightKg(v), value: v.price }] }),
      });
      const data = (await res.json()) as QuoteResponse & { error?: string };
      if (!res.ok) return setPinMsg(data.error ?? "Couldn't check that pincode.");
      const q = data.parcels[0];
      if (!q.options.length) return setPinMsg(q.error ?? "Not deliverable to this pincode yet.");
      const fastest = [...q.options].sort((a, b) => a.etaDays - b.etaDays)[0];
      const cheapest = q.options[0];
      if (mode === "local") return setPinMsg(`Same-day rider available: ${fastest.etaText.toLowerCase()}, from ${inr(cheapest.price)}.`);
      const d = new Date(); d.setDate(d.getDate() + p.dispatchDays + fastest.etaDays);
      setPinMsg(`Delivers by ${d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} with ${fastest.carrier}. ${freeAbove != null && v.price >= freeAbove ? "Free delivery." : `Courier from ${inr(cheapest.price)}${freeAbove != null ? `, free on ₹${freeAbove}+ from this kitchen` : ""}.`}`);
    } catch {
      setPinMsg("Couldn't check that pincode. Try again.");
    }
  };

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-4xl font-medium">{inr(v.price)}</span>
        {off > 0 && (
          <>
            <span className="text-lg text-muted line-through">{inr(v.mrp)}</span>
            <span className="rounded-md bg-chilli/10 px-2 py-0.5 text-sm font-semibold text-chilli">Save {off}%</span>
          </>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">Inclusive of all taxes · {dispatchText(p.dispatchDays)}</p>

      <fieldset className="mt-7">
        <legend className="mb-2.5 text-sm font-semibold">Size</legend>
        <div className="flex flex-wrap gap-2">
          {p.variants.map((x) => (
            <label key={x.id} className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left transition ${x.id === vid ? "border-ink bg-ink text-paper" : "border-clay bg-white hover:border-ink/40"} ${!isAvailable(x) ? "opacity-50" : ""}`}>
              <input type="radio" name="variant" value={x.id} checked={x.id === vid} onChange={() => setVid(x.id)} className="sr-only" />
              <span className={`block text-sm font-semibold ${!isAvailable(x) ? "line-through" : ""}`}>{x.label}</span>
              <span className={`block text-xs ${x.id === vid ? "text-paper/70" : "text-muted"}`}>{!isAvailable(x) ? "Out of stock" : inr(x.price)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {out ? (
        <p className="mt-7 rounded-xl bg-cream px-4 py-3 font-semibold text-ink-soft">This size is out of stock right now. {p.variants.some(isAvailable) ? "Pick another size above." : "Check back soon."}</p>
      ) : (
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-full border border-clay bg-white">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center rounded-l-full hover:bg-cream"><Minus className="h-4 w-4" /></button>
          <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(cap, q + 1))} className="grid h-12 w-11 place-items-center rounded-r-full hover:bg-cream"><Plus className="h-4 w-4" /></button>
        </div>
        <button type="button" onClick={() => add(v.id, qty)} className="h-12 flex-1 rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-paper sm:flex-none">Add to cart</button>
        <button type="button" onClick={() => { add(v.id, qty); router.push("/checkout"); }} className="h-12 flex-1 rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep sm:flex-none">Buy now</button>
        {few != null && <p className="w-full text-sm font-semibold text-chilli">Only {few} left in this size. The kitchen can&apos;t make more right now.</p>}
      </div>
      )}

      <div className="mt-7 rounded-2xl border border-clay bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-semibold"><Truck className="h-4 w-4 text-chilli" /> {mode === "local" ? "Fresh food: same-day rider within the kitchen's city" : "Ships across India by courier"}</div>
        <div className="mt-3 flex gap-2">
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="Pincode" aria-label="Pincode" className="h-10 w-36 rounded-lg border border-clay px-3 text-sm focus:border-chilli focus:outline-none" />
          <button type="button" onClick={() => void checkPin()} className="h-10 rounded-lg px-3 text-sm font-semibold text-chilli hover:bg-chilli/5">Check</button>
        </div>
        {pinMsg && <p className="mt-2 text-sm text-ink-soft">{pinMsg}</p>}
        <p className="mt-3 flex items-start gap-2 border-t border-dashed border-clay pt-3 text-[13px] text-muted"><ShieldCheck className="mt-px h-4 w-4 shrink-0 text-leaf" /> Damaged or leaking on arrival? Send a photo within 48 hours for a free replacement.</p>
      </div>
    </div>
  );
}
