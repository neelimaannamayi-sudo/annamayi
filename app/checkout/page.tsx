"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, MapPin, Banknote, CreditCard, Landmark, Loader2, Lock, Smartphone } from "lucide-react";
import { isPincode } from "@/lib/delivery.ts";
import { inr } from "@/lib/format.ts";
import { useCart } from "@/lib/cart.tsx";
import { useLocation } from "@/lib/location.tsx";
import type { ShippingOption } from "@/lib/shipping/types.ts";
import type { QuoteResponse } from "@/app/api/shipping/quote/route.ts";
import type { PlaceOrderResponse } from "@/app/api/orders/route.ts";
import Summary from "@/components/OrderSummary.tsx";
import ProductThumb from "@/components/ProductThumb.tsx";
import ParcelBadge from "@/components/ParcelBadge.tsx";

const methods = [
  { id: "upi", label: "UPI", note: "GPay, PhonePe, Paytm or any UPI app", Icon: Smartphone },
  { id: "card", label: "Credit or debit card", note: "Visa, Mastercard, RuPay", Icon: CreditCard },
  { id: "netbanking", label: "Net banking", note: "All major banks", Icon: Landmark },
  { id: "cod", label: "Cash on delivery", note: "Courier COD charges are added to delivery", Icon: Banknote },
];

type QuoteState = { status: "idle" | "loading" | "ready" | "error"; mock?: QuoteResponse["mock"]; parcels: Record<string, { options: ShippingOption[]; error?: string }>; message?: string };

export default function Checkout() {
  const { lines, totals, clear, ready, setQuoted, remove, coupon, choices } = useCart();
  const router = useRouter();
  const [method, setMethod] = useState("upi");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", line1: "", line2: "", city: "", pincode: "", state: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quotes, setQuotes] = useState<QuoteState>({ status: "idle", parcels: {} });
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const { location, openPicker } = useLocation();

  // Fill the address from the shopper's chosen delivery location (map or pincode).
  // On first load only empty fields are filled; a new pick on the map replaces the street too.
  const filledOnce = useRef(false);
  useEffect(() => {
    if (!location) return;
    const replace = filledOnce.current;
    filledOnce.current = true;
    setForm((f) => ({
      ...f,
      pincode: location.pincode || f.pincode,
      city: location.city || f.city,
      state: location.state || f.state,
      line1: (replace ? location.line1 : f.line1 || location.line1) || f.line1,
      line2: (replace ? location.area : f.line2 || location.area) || f.line2,
    }));
  }, [location]);

  const parcelSig = useMemo(() => totals.parcels.map((p) => `${p.key}|${p.weightKg}|${p.value}`).join(","), [totals.parcels]);
  const cod = method === "cod";

  // Fetch delivery quotes whenever the pincode, parcels or COD choice change.
  useEffect(() => {
    if (!isPincode(form.pincode) || !totals.parcels.length) { setQuotes({ status: "idle", parcels: {} }); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setQuotes((q) => ({ ...q, status: "loading" }));
      try {
        const res = await fetch("/api/shipping/quote", {
          method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pincode: form.pincode, cod, parcels: totals.parcels.map(({ key, chef, mode, weightKg, value }) => ({ key, chef, mode, weightKg, value })) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Couldn't load delivery options.");
        const r = data as QuoteResponse;
        setQuotes({ status: "ready", mock: r.mock, parcels: Object.fromEntries(r.parcels.map((p) => [p.key, { options: p.options, error: p.error }])) });
        setChosen((prev) => Object.fromEntries(r.parcels.filter((p) => p.options.length).map((p) => [p.key, p.options.some((o) => o.id === prev[p.key]) ? prev[p.key] : p.options[0].id])));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setQuotes({ status: "error", parcels: {}, message: (e as Error).message });
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [form.pincode, parcelSig, cod]); // eslint-disable-line react-hooks/exhaustive-deps

  // Push the selected carriers' prices into cart totals.
  useEffect(() => {
    const q: Record<string, number> = {};
    for (const [key, id] of Object.entries(chosen)) {
      const o = quotes.parcels[key]?.options.find((x) => x.id === id);
      if (o) q[key] = o.price;
    }
    setQuoted(q);
  }, [chosen, quotes, setQuoted]);

  useEffect(() => () => setQuoted({}), [setQuoted]);

  if (!ready) return <div className="container-page min-h-[50vh]" />;
  if (!lines.length)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl font-medium">Your cart is empty</h1>
        <Link href="/search" className="mt-6 inline-flex h-11 items-center rounded-full bg-chilli px-6 font-semibold text-white">Find something delicious</Link>
      </div>
    );

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: k === "pincode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value });

  const blocked = totals.parcels.filter((p) => quotes.status === "ready" && !quotes.parcels[p.key]?.options.length);
  const deliveryReady = quotes.status === "ready" && !blocked.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Please enter your full name.";
    if (!/^[6-9]\d{9}$/.test(form.phone)) er.phone = "Enter a 10-digit Indian mobile number.";
    if (form.line1.trim().length < 5) er.line1 = "Add your house number and street.";
    if (!form.city.trim()) er.city = "Required.";
    if (!isPincode(form.pincode)) er.pincode = "6-digit pincode.";
    if (isPincode(form.pincode) && !deliveryReady) er.delivery = blocked.length ? "Some items can't be delivered to this pincode." : "Delivery options are still loading.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const order = {
      id: "AM" + Date.now().toString().slice(-8),
      total: totals.total,
      name: form.name.split(" ")[0],
      method,
      parcels: totals.parcels.map((p) => {
        const o = quotes.parcels[p.key]?.options.find((x) => x.id === chosen[p.key]);
        return { kitchen: lines.find((l) => l.chef === p.chef)!.product.brand!.kitchen, mode: p.mode, items: p.items, carrier: o ? `${o.carrier}${o.provider !== o.carrier ? ` via ${o.provider}` : ""}` : "", eta: o?.etaText ?? "" };
      }),
    };
    void (async () => {
      // Places the order: the server holds stock (all or nothing), re-prices everything and saves
      // one order per kitchen with the customer's packing choice and special instructions.
      try {
        const res = await fetch("/api/orders", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer: form, method, coupon: coupon || undefined,
            items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
            kitchens: Object.fromEntries(totals.kitchens.map((k) => [k.chef, { intlPacking: k.intlPacking, note: choices[k.chef]?.note, delivery: k.delivery }])),
          }),
        });
        const data = (await res.json()) as PlaceOrderResponse;
        if (!data.ok) {
          setErrors({ stock: data.error || "Some items are no longer available." });
          setBusy(false);
          if (data.problems?.length) router.refresh(); // reload the latest stock so the cart adjusts itself
          return;
        }
        order.id = data.code;
        order.total = data.total;
      } catch {
        setErrors({ stock: "Couldn't place the order. Check your connection and try again." });
        setBusy(false);
        return;
      }
      // Payment gateway and shipment booking go here (see README: Razorpay, Shiprocket create-order, Borzo create-order).
      sessionStorage.setItem("annamayi.lastOrder", JSON.stringify(order));
      clear();
      router.push("/order-confirmed");
    })();
  };

  return (
    <form onSubmit={submit} noValidate className="container-page pt-10">
      <h1 className="text-4xl font-medium">Checkout</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-clay bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-2xl font-medium"><Step n={1} /> Delivery address</h2>
              <button type="button" onClick={openPicker} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-clay px-4 text-sm font-semibold text-chilli hover:border-chilli">
                <MapPin className="h-4 w-4" /> {location?.lat != null ? "Change on map" : "Pick on map"}
              </button>
            </div>
            {location?.formatted && <p className="mt-3 flex items-start gap-2 rounded-lg bg-cream px-3 py-2 text-sm text-ink-soft"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />{location.formatted}</p>}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
              <Field label="Mobile number" value={form.phone} onChange={set("phone")} error={errors.phone} inputMode="tel" autoComplete="tel-national" />
              <Field className="sm:col-span-2" label="House no., building, street" value={form.line1} onChange={set("line1")} error={errors.line1} autoComplete="address-line1" />
              <Field className="sm:col-span-2" label="Area, landmark (optional)" value={form.line2} onChange={set("line2")} autoComplete="address-line2" />
              <Field label="City" value={form.city} onChange={set("city")} error={errors.city} autoComplete="address-level2" />
              <div className="grid grid-cols-2 gap-4">
                <Field label="Pincode" value={form.pincode} onChange={set("pincode")} error={errors.pincode} inputMode="numeric" autoComplete="postal-code" />
                <Field label="State" value={form.state} onChange={set("state")} autoComplete="address-level1" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-clay bg-white p-6">
            <h2 className="flex items-center gap-3 text-2xl font-medium"><Step n={2} /> Delivery</h2>
            {!isPincode(form.pincode) ? (
              <p className="mt-4 text-muted">Enter your pincode above to see couriers, prices and delivery dates for each parcel.</p>
            ) : quotes.status === "error" ? (
              <p className="mt-4 text-chilli">{quotes.message}</p>
            ) : (
              <div className="mt-6 space-y-6">
                {totals.parcels.map((p) => {
                  const chef = lines.find((l) => l.chef === p.chef)!.product.brand!;
                  const q = quotes.parcels[p.key];
                  const loading = quotes.status !== "ready";
                  return (
                    <div key={p.key} className="rounded-xl border border-clay">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clay bg-cream/50 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold">{chef.kitchen}</span>
                          <span className="text-muted">from {chef.city} · {p.items} {p.items === 1 ? "item" : "items"} · {p.weightKg} kg</span>
                        </div>
                        <ParcelBadge mode={p.mode} />
                      </div>
                      <div className="p-3">
                        <div className="mb-3 flex flex-wrap gap-2 px-1">
                          {p.lines.map((l) => {
                            const cl = lines.find((x) => x.variantId === l.variantId)!;
                            return (
                              <span key={l.variantId} className="flex items-center gap-2 rounded-full border border-clay py-1 pr-3 pl-1 text-sm">
                                <span className="h-6 w-6 overflow-hidden rounded-full"><ProductThumb p={cl.product} /></span>
                                {cl.product.name} × {l.qty}
                              </span>
                            );
                          })}
                        </div>
                        {loading ? (
                          <p className="flex items-center gap-2 px-1 py-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" /> Checking couriers…</p>
                        ) : q?.options.length ? (
                          <div className="grid gap-2">
                            {q.options.map((o) => (
                              <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${chosen[p.key] === o.id ? "border-ink bg-cream/60" : "border-clay hover:border-ink/40"}`}>
                                <input type="radio" name={`ship-${p.key}`} checked={chosen[p.key] === o.id} onChange={() => setChosen({ ...chosen, [p.key]: o.id })} className="h-4 w-4 accent-chilli" />
                                <span className="flex-1">
                                  <span className="font-semibold">{o.carrier}</span>
                                  <span className="text-muted"> · {o.etaText}{o.note ? ` · ${o.note}` : ""}</span>
                                </span>
                                <span className="font-semibold">{p.free ? <><s className="mr-1 font-normal text-muted">{inr(o.price)}</s><span className="text-leaf">Free</span></> : inr(o.price)}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-chilli/5 px-3 py-3 text-sm">
                            <span className="flex items-start gap-2 text-chilli"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{q?.error ?? "Not deliverable to this pincode."}</span>
                            <button type="button" onClick={() => p.lines.forEach((l) => remove(l.variantId))} className="rounded-full border border-chilli px-3 py-1 font-semibold text-chilli hover:bg-chilli hover:text-white">Remove these items</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {quotes.mock && (quotes.mock.courier || quotes.mock.local) && (
                  <p className="text-xs text-muted">Demo prices: add Shiprocket and Borzo API keys in .env.local for live rates.</p>
                )}
              </div>
            )}
            {errors.delivery && <p className="mt-3 text-sm text-chilli">{errors.delivery}</p>}
          </section>

          <section className="rounded-2xl border border-clay bg-white p-6">
            <h2 className="flex items-center gap-3 text-2xl font-medium"><Step n={3} /> Payment</h2>
            <div className="mt-6 grid gap-3">
              {methods.map(({ id, label, note, Icon }) => (
                <label key={id} className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${method === id ? "border-ink bg-cream/60" : "border-clay hover:border-ink/40"}`}>
                  <input type="radio" name="pay" value={id} checked={method === id} onChange={() => setMethod(id)} className="h-4 w-4 accent-chilli" />
                  <Icon className="h-5 w-5 text-chilli" />
                  <span className="flex-1"><span className="block font-semibold">{label}</span><span className="text-sm text-muted">{note}</span></span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-44 lg:self-start">
          <div className="rounded-2xl border border-clay bg-white p-6">
            <h2 className="text-2xl font-medium">Summary</h2>
            <Summary />
            {errors.stock && <p role="alert" className="mt-5 rounded-lg bg-turmeric-soft px-3 py-2 text-sm">{errors.stock}</p>}
            <button disabled={busy || (isPincode(form.pincode) && !deliveryReady)} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-chilli font-semibold text-white hover:bg-chilli-deep disabled:opacity-60">
              <Lock className="h-4 w-4" /> {busy ? "Placing order…" : `Place order · ${inr(totals.total)}`}
            </button>
            <p className="mt-3 text-center text-xs text-muted">This is a demo checkout. No payment is taken.</p>
          </div>
        </aside>
      </div>
    </form>
  );
}

function Step({ n }: { n: number }) {
  return <span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-sans text-sm font-semibold text-paper">{n}</span>;
}

function Field({ label, error, className = "", ...rest }: { label: string; error?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input {...rest} aria-invalid={!!error} className={`h-11 w-full rounded-lg border bg-white px-3 focus:outline-none ${error ? "border-chilli" : "border-clay focus:border-ink"}`} />
      {error && <span className="mt-1 block text-sm text-chilli">{error}</span>}
    </label>
  );
}
