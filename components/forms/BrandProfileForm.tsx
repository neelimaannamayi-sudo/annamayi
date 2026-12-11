"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/auth/actions.ts";
import type { BrandRow } from "@/lib/catalog.ts";
import { regions } from "@/lib/data.ts";
import { FormError, Input, Select, Submit, Textarea } from "./ui.tsx";

export default function BrandProfileForm({ action, brand }: { action: (s: FormState, f: FormData) => Promise<FormState>; brand: BrandRow }) {
  const [state, run] = useActionState(action, undefined);
  const v = { kitchen: brand.kitchen_name, city: brand.city, region: brand.region, pincode: brand.pincode, addressLine: brand.address_line ?? "", state: brand.state ?? "", phone: brand.phone, fssai: brand.fssai_number ?? "", speciality: brand.speciality, story: brand.story ?? "",
    freeAbove: brand.free_delivery_above ?? "", packPrice: brand.intl_packing_price ?? "", discAbove: brand.extra_discount_above ?? "", discPct: brand.extra_discount_pct ?? "",
    ...(state?.fields ?? {}) } as Record<string, string>;
  return (
    <form action={run} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError error={state?.error} />{v.saved && !state?.error && <p className="rounded-lg bg-leaf-soft px-3 py-2.5 text-sm text-leaf">Saved.</p>}</div>
      <Input className="sm:col-span-2" label="Brand name" name="kitchen" required defaultValue={v.kitchen} />
      <Input label="City" name="city" required defaultValue={v.city} />
      <Select label="Region" name="region" defaultValue={v.region} options={regions.map((r) => [r, r] as [string, string])} />
      <Input className="sm:col-span-2" label="Pickup address" name="addressLine" autoComplete="street-address" placeholder="Door no., street, area" defaultValue={v.addressLine} hint="Where DTDC collects your parcels. Printed on every shipping label." />
      <Input label="State" name="state" autoComplete="address-level1" placeholder="e.g. Andhra Pradesh" defaultValue={v.state} />
      <Input label="Pickup pincode" name="pincode" inputMode="numeric" maxLength={6} defaultValue={v.pincode} />
      <Input label="Mobile number" name="phone" inputMode="tel" defaultValue={v.phone} />
      <Input label="FSSAI registration" name="fssai" inputMode="numeric" maxLength={14} defaultValue={v.fssai} />
      <Input label="Known for" name="speciality" defaultValue={v.speciality} />
      <Textarea className="sm:col-span-2" label="Your story" name="story" rows={5} defaultValue={v.story} />

      <fieldset className="mt-4 grid gap-4 border-t border-clay pt-6 sm:col-span-2 sm:grid-cols-2">
        <legend className="sr-only">Cart offers</legend>
        <div className="sm:col-span-2">
          <h2 className="text-xl font-semibold">Cart offers</h2>
          <p className="mt-1 text-sm text-muted">Shown to customers in their cart, under your products. Each offer only appears once you fill it in. Leave a box blank to not offer it.</p>
        </div>
        <Input label="Free delivery on orders above (₹)" name="freeAbove" inputMode="numeric" placeholder="e.g. 999" defaultValue={String(v.freeAbove)} hint="Courier delivery is free when a customer's order from you reaches this. Blank = customers always pay delivery." />
        <Input label="International packing, per pack (₹)" name="packPrice" inputMode="numeric" placeholder="e.g. 60" defaultValue={String(v.packPrice)} hint="Vacuum-sealed, double-boxed packing for carrying abroad. Blank or 0 = not offered." />
        <Input label="Extra discount on orders above (₹)" name="discAbove" inputMode="numeric" placeholder="e.g. 3000" defaultValue={String(v.discAbove)} />
        <Input label="Extra discount (%)" name="discPct" inputMode="numeric" placeholder="e.g. 5" defaultValue={String(v.discPct)} hint="Both boxes blank = no extra discount." />
      </fieldset>
      <div className="sm:col-span-2"><Submit>Save profile</Submit></div>
    </form>
  );
}
