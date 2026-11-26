"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { inr } from "@/lib/format.ts";

type Order = { id: string; total: number; parcels: { kitchen: string; items: number; mode?: string; carrier?: string; eta?: string }[]; name: string };
const steps = ["Placed", "Accepted by kitchen", "Cooking & packing", "Shipped", "Delivered"];

export default function Confirmed() {
  const [o, setO] = useState<Order | null>(null);
  useEffect(() => { try { setO(JSON.parse(sessionStorage.getItem("annamayi.lastOrder") ?? "null")); } catch {} }, []);

  return (
    <div className="container-page max-w-3xl py-16 text-center">
      <svg viewBox="0 0 80 80" className="mx-auto h-20 w-20" aria-hidden><circle cx="40" cy="40" r="38" fill="#dfe9d6" /><path d="M24 41 l11 11 l22 -24" stroke="#3d6a3a" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h1 className="mt-6 text-4xl font-medium md:text-5xl">{o ? `Thank you, ${o.name}.` : "Thank you."}</h1>
      <p className="mt-3 text-lg text-ink-soft">Your order is with the kitchens. They&rsquo;ll start cooking shortly.</p>
      {o && (
        <div className="mt-10 rounded-2xl border border-clay bg-white p-6 text-left">
          <div className="flex flex-wrap justify-between gap-2 border-b border-clay pb-4">
            <p>Order <b>#{o.id}</b></p>
            <p className="font-semibold">{inr(o.total)}</p>
          </div>
          <ol className="mt-6 grid grid-cols-5 gap-2 text-center text-xs">
            {steps.map((s, i) => (
              <li key={s} className="flex flex-col items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${i === 0 ? "bg-leaf ring-4 ring-leaf-soft" : "bg-clay"}`} />
                <span className={i === 0 ? "font-semibold" : "text-muted"}>{s}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-6 space-y-2 border-t border-dashed border-clay pt-4 text-sm">
            {o.parcels.map((p, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2">
                <span><b className="font-semibold">{p.kitchen}</b> <span className="text-muted">· {p.items} {p.items === 1 ? "item" : "items"}{p.mode === "local" ? " · fresh" : ""}</span></span>
                <span className="text-muted">{p.carrier}{p.eta ? ` · ${p.eta}` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link href="/" className="mt-10 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-paper">Keep browsing</Link>
    </div>
  );
}
