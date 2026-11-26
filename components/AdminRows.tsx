import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { BrandRow } from "@/lib/catalog.ts";
import type { Product } from "@/lib/data.ts";
import { getCategory } from "@/lib/data.ts";
import { inr } from "@/lib/format.ts";
import { setBrandStatus, setBrandVerified, setProductStatus } from "@/lib/admin-actions.ts";
import { StatusPill } from "./PanelShell.tsx";
import ProductThumb from "./ProductThumb.tsx";

const btn = "h-9 rounded-full px-4 text-sm font-semibold";

export function BrandAdminRow({ b }: { b: BrandRow }) {
  return (
    <li className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">{b.kitchen_name}{!!b.verified && <BadgeCheck className="h-4 w-4 text-leaf" />} <StatusPill status={b.status} /></p>
          <p className="text-sm text-muted">{b.owner_name} · {b.city}, {b.region} · {b.pincode} · {b.phone}</p>
          <p className="text-sm text-muted">FSSAI: {b.fssai_number ?? "not provided"} · Known for: {b.speciality || "-"}</p>
          {b.story && <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-ink-soft">{b.story}</p>}
        </div>
        {b.status === "approved" && <Link href={`/chef/${b.slug}`} className="text-sm font-semibold text-chilli">Shop page →</Link>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {b.status !== "approved" && (
          <form action={setBrandStatus}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="approved" /><button className={`${btn} bg-leaf text-white`}>Approve</button></form>
        )}
        {b.status !== "rejected" && b.status !== "suspended" && (
          <form action={setBrandStatus} className="flex gap-2">
            <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={b.status === "approved" ? "suspended" : "rejected"} />
            <input name="note" placeholder="Reason (shown to the kitchen)" className="h-9 w-64 rounded-full border border-clay px-3 text-sm" />
            <button className={`${btn} border border-chilli text-chilli`}>{b.status === "approved" ? "Suspend" : "Reject"}</button>
          </form>
        )}
        <form action={setBrandVerified}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="verified" value={b.verified ? "0" : "1"} /><button className={`${btn} border border-clay`}>{b.verified ? "Remove verified tick" : "Mark kitchen verified"}</button></form>
      </div>
    </li>
  );
}

export function ProductAdminRow({ p }: { p: Product }) {
  return (
    <li className="flex flex-wrap items-center gap-4 p-4">
      <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><ProductThumb p={p} /></span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">{p.name} <StatusPill status={p.status ?? "pending"} /></p>
        <p className="text-sm text-muted">by {p.brand?.kitchen} · {getCategory(p.category)?.name} · {p.shelfLife} · {p.variants.map((v) => `${v.label} ${inr(v.price)}`).join(", ")}</p>
        <p className="mt-1 line-clamp-1 text-sm text-ink-soft">{p.blurb}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {p.status !== "live" && <form action={setProductStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="live" /><button className={`${btn} bg-leaf text-white`}>Approve</button></form>}
        {p.status !== "rejected" && (
          <form action={setProductStatus} className="flex gap-2">
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="rejected" />
            <input name="note" placeholder="What needs changing?" className="h-9 w-52 rounded-full border border-clay px-3 text-sm" />
            <button className={`${btn} border border-chilli text-chilli`}>{p.status === "live" ? "Unpublish" : "Reject"}</button>
          </form>
        )}
      </div>
    </li>
  );
}
