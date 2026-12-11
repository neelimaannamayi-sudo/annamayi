"use client";

import { useActionState, useState } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { liveCategories, regions, tagLabels, type Product } from "@/lib/data.ts";
import type { FormState } from "@/lib/auth/actions.ts";
import { FormError, Input, Select, Submit, Textarea } from "./ui.tsx";

type Action = (s: FormState, f: FormData) => Promise<FormState>;
type Row = { key: number; id: string; label: string; price: string; mrp: string; inStock: boolean; stock: string };

const sellerTags = ["no-preservatives", "desi-ghee", "cold-pressed-oil", "stone-ground", "no-onion-garlic", "jain", "vegan", "eggless", "millet", "gluten-free", "no-added-sugar", "refined-sugar-free", "kid-friendly", "seasonal", "gift"];

export default function ProductForm({ action, product, defaultRegion }: { action: Action; product?: Product; defaultRegion: string }) {
  const [state, run] = useActionState(action, undefined);
  const v = { ...(product ? {
    name: product.name, localName: product.localName ?? "", category: product.category, region: product.region, diet: product.diet,
    spice: String(product.spice), shelfLife: product.shelfLife, dispatchDays: String(product.dispatchDays), blurb: product.blurb,
    ingredients: product.ingredients, storage: product.storage,
  } : { region: defaultRegion, spice: "1", dispatchDays: "1", diet: "veg" }), ...(state?.fields ?? {}) } as Record<string, string>;

  const [rows, setRows] = useState<Row[]>(
    product?.variants.map((x, i) => ({ key: i, id: x.id, label: x.label, price: String(x.price), mrp: String(x.mrp), inStock: x.inStock !== false, stock: x.stock == null ? "" : String(x.stock) })) ?? [{ key: 0, id: "", label: "250 g", price: "", mrp: "", inStock: true, stock: "" }],
  );
  const [preview, setPreview] = useState<string | null>(product?.image ?? null);
  const [removeImage, setRemoveImage] = useState(false);

  return (
    <form action={run} className="space-y-8">
      {product?.id && <input type="hidden" name="id" value={product.id} />}
      <FormError error={state?.error} />

      <section className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div>
          <span className="mb-1.5 block text-sm font-medium">Photo</span>
          <label className="relative grid aspect-[4/5] cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-clay bg-cream text-center hover:border-ink/40">
            {preview && !removeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="px-4 text-sm text-muted"><ImagePlus className="mx-auto mb-2 h-6 w-6" />Upload a photo<br /><span className="text-xs">JPG, PNG or WebP, under 4 MB</span></span>
            )}
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPreview(URL.createObjectURL(f)); setRemoveImage(false); } }} />
          </label>
          {preview && !removeImage && <button type="button" onClick={() => setRemoveImage(true)} className="mt-2 text-sm text-muted hover:text-chilli">Remove photo</button>}
          {removeImage && <input type="hidden" name="removeImage" value="1" />}
          <p className="mt-2 text-xs text-muted">Without a photo, we show an illustrated label in your category&rsquo;s colours.</p>
        </div>

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Input className="sm:col-span-2" label="Product name" name="name" required defaultValue={v.name} placeholder="e.g. Gongura Pickle" />
          <Input label="Name in your language (optional)" name="localName" defaultValue={v.localName} placeholder="e.g. ఆవకాయ" />
          <Select label="Category" name="category" defaultValue={v.category ?? ""} options={[["", "Choose…"], ...liveCategories.map((c) => [c.slug, c.name] as [string, string])]} />
          <Select label="Region / cuisine" name="region" defaultValue={v.region} options={regions.map((r) => [r, r] as [string, string])} />
          <Select label="Food type" name="diet" defaultValue={v.diet} options={[["veg", "Vegetarian"], ["egg", "Contains egg"], ["nonveg", "Non-vegetarian"]]} />
          <Select label="Spice level" name="spice" defaultValue={v.spice} options={[["0", "Mild"], ["1", "Gentle heat"], ["2", "Medium hot"], ["3", "Fiery"]]} />
          <Input label="Shelf life" name="shelfLife" required defaultValue={v.shelfLife} placeholder='"Same day", "5 days", "6 months"' hint="7 days or less is delivered same-day in your city only." />
          <Input label="Ships within (days)" name="dispatchDays" type="number" min={0} max={14} defaultValue={v.dispatchDays} hint="0 = same day" />
          <label className="flex items-center gap-3 self-end pb-3 text-[15px]">
            <input type="checkbox" name="madeToOrder" defaultChecked={product?.madeToOrder} className="h-4 w-4 accent-chilli" /> Cooked fresh after each order
          </label>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Sizes and prices</h2>
        <div className="overflow-hidden rounded-xl border border-clay">
          <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_7.5rem_minmax(0,1fr)_40px] gap-3 bg-cream px-4 py-2 text-xs font-semibold tracking-wide text-muted uppercase sm:grid">
            <span>Size / pack</span><span>Selling price ₹</span><span>MRP ₹</span><span>Available</span><span>Can make</span><span />
          </div>
          {rows.map((r, i) => (
            <div key={r.key} className="grid grid-cols-2 gap-3 border-t border-clay p-3 first:border-t-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_7.5rem_minmax(0,1fr)_40px] sm:px-4">
              <input type="hidden" name="vId" value={r.id} />
              <input name="vLabel" defaultValue={r.label} placeholder="500 g" aria-label="Size" className="col-span-2 h-10 rounded-lg border border-clay px-3 sm:col-span-1" />
              <input name="vPrice" defaultValue={r.price} type="number" min={10} placeholder="Price" aria-label="Selling price" className="h-10 w-full min-w-0 rounded-lg border border-clay px-3" />
              <input name="vMrp" defaultValue={r.mrp} type="number" min={10} placeholder="MRP" aria-label="MRP" className="h-10 w-full min-w-0 rounded-lg border border-clay px-3" />
              <StockCheck initial={r.inStock} />
              <input name="vStock" defaultValue={r.stock} type="number" min={0} max={100000} placeholder="No limit" aria-label="How many you can make (leave blank for no limit)" title="How many you can make. Leave blank for no limit." className="h-10 w-full min-w-0 rounded-lg border border-clay px-3" />
              <button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Remove size" className="grid h-10 place-items-center rounded-lg text-muted hover:bg-chilli/5 hover:text-chilli disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted"><b>Can make</b> is optional. Fill it when you can only cook a limited number (say 60 this week). It goes down with every order and the size shows as sold out at 0. Leave it blank for no limit.</p>
        <button type="button" onClick={() => setRows([...rows, { key: Date.now(), id: "", label: "", price: "", mrp: "", inStock: true, stock: "" }])} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-chilli"><Plus className="h-4 w-4" /> Add another size</button>
      </section>

      <section className="grid gap-4">
        <Textarea label="Description" name="blurb" required rows={3} defaultValue={v.blurb} placeholder="What does it taste like? What makes yours special?" />
        <Textarea label="Ingredients" name="ingredients" required rows={2} defaultValue={v.ingredients} placeholder="Raw mango, cold-pressed sesame oil, mustard, red chilli, salt" />
        <Textarea label="Storage & use (optional)" name="storage" rows={2} defaultValue={v.storage} placeholder="Use a dry spoon. Refrigerate after opening." />
      </section>

      <fieldset>
        <legend className="mb-3 text-xl font-semibold">Labels</legend>
        <div className="flex flex-wrap gap-2">
          {sellerTags.map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="checkbox" name="tags" value={t} defaultChecked={product?.tags.includes(t)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-clay bg-white px-3 py-1.5 text-sm peer-checked:border-leaf peer-checked:bg-leaf-soft peer-checked:text-leaf peer-focus-visible:ring-2 peer-focus-visible:ring-chilli">{tagLabels[t]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4 border-t border-clay pt-6">
        <Submit>{product ? "Save changes" : "Submit for review"}</Submit>
        <p className="text-sm text-muted">{product?.status === "live" ? "Changes show on the shop straight away." : "Our team checks new products, usually within a day."}</p>
      </div>
    </form>
  );
}

/** "In stock" switch for one size. Posts vStock=1/0 so it lines up with the other size fields. */
function StockCheck({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <label className="flex h-10 cursor-pointer items-center gap-2 text-sm font-medium whitespace-nowrap">
      <input type="hidden" name="vInStock" value={on ? "1" : "0"} />
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-4 w-4 accent-leaf" />
      <span className={on ? "text-leaf" : "text-muted"}>{on ? "In stock" : "Paused"}</span>
    </label>
  );
}
