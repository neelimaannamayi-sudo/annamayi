"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { categories, liveCategories, regions, tagLabels, type Product } from "@/lib/data.ts";
import { searchProducts, type Filters, type SortKey } from "@/lib/search.ts";
import ProductCard from "./ProductCard.tsx";

const sorts: [SortKey, string][] = [["relevance", "Recommended"], ["popular", "Most ordered"], ["rating", "Highest rated"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["newest", "Newest"]];
const diets: [string, string][] = [["veg", "Vegetarian"], ["egg", "Contains egg"], ["nonveg", "Non-vegetarian"]];
const spices: [string, string][] = [["0", "Mild"], ["1", "Gentle heat"], ["2", "Medium hot"], ["3", "Fiery"]];
const featuredTags = ["no-preservatives", "desi-ghee", "millet", "no-onion-garlic", "jain", "vegan", "eggless", "gift", "seasonal"];
const prices: [string, string][] = [["200", "Under ₹200"], ["400", "Under ₹400"], ["700", "Under ₹700"]];

export default function Catalog({ lockedCategory, products }: { lockedCategory?: string; products: Product[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const list = (k: string) => params.get(k)?.split(",").filter(Boolean) ?? [];
  const filters: Filters = {
    q: params.get("q") ?? "",
    category: lockedCategory ? [lockedCategory] : list("category"),
    region: list("region"),
    diet: list("diet"),
    spice: list("spice").map(Number),
    tags: list("tags"),
    maxPrice: Number(params.get("max")) || undefined,
    minRating: Number(params.get("rating")) || undefined,
    sameDay: params.get("sameday") === "1",
  };
  const sort = (params.get("sort") as SortKey) || "relevance";
  const results = useMemo(() => searchProducts(products, filters, sort), [params, lockedCategory, products]); // eslint-disable-line react-hooks/exhaustive-deps

  const push = (next: URLSearchParams) => router.replace(`${path}${next.size ? `?${next}` : ""}`, { scroll: false });
  const toggle = (k: string, val: string) => {
    const n = new URLSearchParams(params);
    const cur = new Set(list(k));
    cur.has(val) ? cur.delete(val) : cur.add(val);
    cur.size ? n.set(k, [...cur].join(",")) : n.delete(k);
    push(n);
  };
  const setOne = (k: string, val?: string) => {
    const n = new URLSearchParams(params);
    val && params.get(k) !== val ? n.set(k, val) : n.delete(k);
    push(n);
  };
  const clearAll = () => { const n = new URLSearchParams(); if (filters.q) n.set("q", filters.q); push(n); };

  const activeChips: [string, string, string][] = [
    ...(!lockedCategory ? list("category").map((v) => ["category", v, categories.find((c) => c.slug === v)?.name ?? v] as [string, string, string]) : []),
    ...list("region").map((v) => ["region", v, v] as [string, string, string]),
    ...list("diet").map((v) => ["diet", v, diets.find((d) => d[0] === v)?.[1] ?? v] as [string, string, string]),
    ...list("spice").map((v) => ["spice", v, spices.find((d) => d[0] === v)?.[1] ?? v] as [string, string, string]),
    ...list("tags").map((v) => ["tags", v, tagLabels[v] ?? v] as [string, string, string]),
  ];

  const panel = (
    <div className="space-y-8">
      {!lockedCategory && (
        <Group title="Category">
          {liveCategories.map((c) => <Check key={c.slug} label={c.name} count={products.filter((p) => p.category === c.slug).length} checked={list("category").includes(c.slug)} onChange={() => toggle("category", c.slug)} />)}
        </Group>
      )}
      <Group title="Food type">
        {diets.map(([v, l]) => <Check key={v} label={l} checked={list("diet").includes(v)} onChange={() => toggle("diet", v)} />)}
      </Group>
      <Group title="Spice level">
        <div className="flex flex-wrap gap-2">
          {spices.map(([v, l]) => <Pill key={v} active={list("spice").includes(v)} onClick={() => toggle("spice", v)}>{l}</Pill>)}
        </div>
      </Group>
      <Group title="Region">
        {regions.filter((r) => products.some((p) => p.region === r)).map((r) => <Check key={r} label={r} checked={list("region").includes(r)} onChange={() => toggle("region", r)} />)}
      </Group>
      <Group title="Price">
        <div className="flex flex-wrap gap-2">
          {prices.map(([v, l]) => <Pill key={v} active={params.get("max") === v} onClick={() => setOne("max", v)}>{l}</Pill>)}
        </div>
      </Group>
      <Group title="Rating">
        <div className="flex flex-wrap gap-2">
          {["4.5", "4.8"].map((v) => <Pill key={v} active={params.get("rating") === v} onClick={() => setOne("rating", v)}>{v}★ &amp; above</Pill>)}
        </div>
      </Group>
      <Group title="Good to know">
        {products.some((p) => p.dispatchDays === 0) && <Check label="Same-day delivery" checked={filters.sameDay!} onChange={() => setOne("sameday", "1")} />}
        {featuredTags.map((t) => <Check key={t} label={tagLabels[t]} checked={list("tags").includes(t)} onChange={() => toggle("tags", t)} />)}
      </Group>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
      <aside className="hidden lg:block">{panel}</aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-clay pb-4">
          <p className="text-sm text-muted"><b className="font-semibold text-ink">{results.length}</b> {results.length === 1 ? "dish" : "dishes"}{filters.q ? <> for &ldquo;<span className="text-ink">{filters.q}</span>&rdquo;</> : null}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full border border-clay bg-white px-4 text-sm font-semibold lg:hidden"><SlidersHorizontal className="h-4 w-4" /> Filters{activeChips.length ? ` (${activeChips.length})` : ""}</button>
            <label className="sr-only" htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setOne("sort", e.target.value === "relevance" ? undefined : e.target.value)} className="h-10 rounded-full border border-clay bg-white px-4 text-sm font-medium focus:border-chilli focus:outline-none">
              {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {activeChips.map(([k, v, l]) => (
              <button key={k + v} onClick={() => toggle(k, v)} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[13px] font-medium text-paper">{l}<X className="h-3.5 w-3.5" /></button>
            ))}
            <button onClick={clearAll} className="px-2 text-sm font-semibold text-chilli hover:underline">Clear all</button>
          </div>
        )}

        {results.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">{results.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        ) : (
          <div className="rounded-3xl border border-dashed border-clay py-20 text-center">
            <p className="font-display text-2xl">Nothing on the stove for that yet.</p>
            <p className="mt-2 text-muted">Try fewer filters, or search for a dish, a city or a chef.</p>
            <button onClick={clearAll} className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">Clear filters</button>
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-paper p-6 pb-28">
            <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-medium">Filters</h2><button onClick={() => setOpen(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream"><X className="h-5 w-5" /></button></div>
            {panel}
            <div className="fixed inset-x-0 bottom-0 flex gap-3 border-t border-clay bg-paper p-4">
              <button onClick={clearAll} className="h-12 flex-1 rounded-full border border-ink/20 font-semibold">Clear</button>
              <button onClick={() => setOpen(false)} className="h-12 flex-[2] rounded-full bg-chilli font-semibold text-white">Show {results.length} dishes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold tracking-[0.12em] text-muted uppercase">{title}</legend>
      <div className="space-y-2">{children}</div>
    </fieldset>
  );
}

function Check({ label, checked, onChange, count }: { label: string; checked: boolean; onChange: () => void; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded accent-chilli" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-muted">{count}</span>}
    </label>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={active} className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${active ? "border-ink bg-ink text-paper" : "border-clay bg-white hover:border-ink/40"}`}>{children}</button>;
}
