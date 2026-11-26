import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser, productsForBrand } from "@/lib/catalog.ts";
import { getCategory } from "@/lib/data.ts";
import { inr } from "@/lib/format.ts";
import ProductThumb from "@/components/ProductThumb.tsx";
import { StatusPill } from "@/components/PanelShell.tsx";
import StockSwitches from "@/components/StockSwitches.tsx";

export const metadata = { title: "Kitchen dashboard" };

export default async function BrandHome({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  const items = await productsForBrand(b.id);
  const { saved } = await searchParams;
  const live = items.filter((p) => p.status === "live").length;

  return (
    <div>
      {b.status !== "approved" && (
        <div className={`mb-8 rounded-2xl p-5 ${b.status === "pending" ? "bg-turmeric-soft" : "bg-chilli/10"}`}>
          <p className="font-semibold">{b.status === "pending" ? "Your kitchen is waiting for approval" : b.status === "rejected" ? "Your kitchen application needs changes" : "Your kitchen is suspended"}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {b.status === "pending" ? "You can add products now. They'll appear in the shop once our team approves your kitchen, usually within two working days." : b.admin_note || "Please contact the Annamayi team."}
          </p>
        </div>
      )}
      {saved && <p className="mb-6 rounded-lg bg-leaf-soft px-4 py-3 text-sm font-medium text-leaf">Product saved.</p>}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Your products</h1>
          <p className="mt-1 text-muted">{items.length} listed · {live} live in the shop · switch sizes on or off, or set how many you can make</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/brand/products/bulk" className="inline-flex h-11 items-center gap-2 rounded-full border border-ink px-5 font-semibold hover:bg-ink hover:text-paper"><Upload className="h-4 w-4" /> Bulk upload</Link>
          <Link href="/brand/products/new" className="inline-flex h-11 items-center gap-2 rounded-full bg-chilli px-5 font-semibold text-white hover:bg-chilli-deep"><Plus className="h-4 w-4" /> Add a product</Link>
        </div>
      </div>

      {items.length ? (
        <ul className="divide-y divide-clay overflow-hidden rounded-2xl border border-clay bg-white">
          {items.map((p) => (
            <li key={p.id} className="p-4">
              <Link href={`/brand/products/${p.id}`} className="-m-2 flex items-center gap-4 rounded-xl p-2 hover:bg-cream/50">
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><ProductThumb p={p} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block text-sm text-muted">{getCategory(p.category)?.name} · {p.variants.map((v) => `${v.label} ${inr(v.price)}`).join(" · ")}</span>
                </span>
                <StatusPill status={p.status ?? "pending"} />
              </Link>
              <div className="mt-3 sm:pl-20"><StockSwitches variants={p.variants} /></div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-clay py-16 text-center">
          <p className="text-2xl font-semibold">Your shelf is empty</p>
          <p className="mt-2 text-muted">Add your first product. It takes about three minutes.</p>
        </div>
      )}
    </div>
  );
}
