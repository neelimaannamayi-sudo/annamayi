"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/lib/auth/actions.ts";
import { regions } from "@/lib/data.ts";
import { FormError, Input, Select, Submit, Textarea } from "./ui.tsx";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

export function LoginForm({ action, next }: { action: Action; next?: string }) {
  const [state, run] = useActionState(action, undefined);
  return (
    <form action={run} className="space-y-4">
      <FormError error={state?.error} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required />
      <Submit className="w-full">Sign in</Submit>
    </form>
  );
}

export function CustomerRegisterForm({ action }: { action: Action }) {
  const [state, run] = useActionState(action, undefined);
  const v = state?.fields ?? {};
  return (
    <form action={run} className="space-y-4">
      <FormError error={state?.error} />
      <Input label="Full name" name="name" autoComplete="name" required defaultValue={v.name} />
      <Input label="Email" name="email" type="email" autoComplete="email" required defaultValue={v.email} />
      <Input label="Mobile number (optional)" name="phone" inputMode="tel" autoComplete="tel-national" defaultValue={v.phone} />
      <Input label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters, with a number." />
      <Submit className="w-full">Create account</Submit>
    </form>
  );
}

export function BrandRegisterForm({ action }: { action: Action }) {
  const [state, run] = useActionState(action, undefined);
  const v = state?.fields ?? {};
  return (
    <form action={run} className="space-y-8">
      <FormError error={state?.error} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-xl font-medium">About you</legend>
        <Input label="Your full name" name="owner" autoComplete="name" required defaultValue={v.owner} />
        <Input label="Mobile number" name="phone" inputMode="tel" autoComplete="tel-national" required defaultValue={v.phone} />
        <Input label="Email (for sign-in)" name="email" type="email" autoComplete="email" required defaultValue={v.email} />
        <Input label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters, with a number." />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-xl font-medium">Your kitchen brand</legend>
        <Input className="sm:col-span-2" label="Brand name" name="kitchen" required placeholder="e.g. Amma's Pickle House" defaultValue={v.kitchen} hint="Shown under every product you list." />
        <Input label="City" name="city" required defaultValue={v.city} />
        <Select label="Region / cuisine" name="region" defaultValue={v.region || ""} options={[["", "Choose…"], ...regions.map((r) => [r, r] as [string, string])]} />
        <Input label="Pickup pincode" name="pincode" inputMode="numeric" maxLength={6} required defaultValue={v.pincode} hint="Where couriers and riders collect orders." />
        <Input label="FSSAI registration (optional)" name="fssai" inputMode="numeric" maxLength={14} defaultValue={v.fssai} hint="14 digits. We can help you get one." />
        <Input className="sm:col-span-2" label="What are you known for?" name="speciality" placeholder="e.g. Avakaya and gongura pickles" defaultValue={v.speciality} />
        <Textarea className="sm:col-span-2" label="Your story" name="story" rows={4} placeholder="Who taught you to cook? What makes your food different?" defaultValue={v.story} />
      </fieldset>
      <Submit className="w-full">Register my kitchen</Submit>
      <p className="text-center text-sm text-muted">Already registered? <Link href="/brand/login" className="font-semibold text-chilli">Kitchen sign-in</Link></p>
    </form>
  );
}
