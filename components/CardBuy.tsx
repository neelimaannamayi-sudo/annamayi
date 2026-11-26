"use client";
import { useState } from "react";
import { discountPct, isAvailable, lowStock, type Variant } from "@/lib/data.ts";
import { inr } from "@/lib/format.ts";
import QuickAdd from "./QuickAdd.tsx";

/** Weight / pack-size picker + price + add button, shown on every product card. */
export default function CardBuy({ variants, dispatch }: { variants: Variant[]; dispatch: string }) {
  const firstInStock = variants.findIndex(isAvailable);
  const [i, setI] = useState(firstInStock < 0 ? 0 : firstInStock);
  const v = variants[i];
  const off = discountPct(v);
  const soldOut = !isAvailable(v);
  const few = lowStock(v);

  return (
    <div className="relative z-10 mt-auto pt-3">
      {variants.length > 1 ? (
        <div role="radiogroup" aria-label="Choose weight" className="mb-2.5 flex flex-wrap gap-1.5">
          {variants.map((x, k) => {
            const out = !isAvailable(x);
            const on = k === i;
            return (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={out}
                onClick={() => setI(k)}
                className={`h-7 rounded-md border px-2 text-xs font-medium transition-colors ${
                  on ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white text-ink-soft hover:border-ink/40"
                } ${out ? "cursor-not-allowed line-through opacity-40" : ""}`}
              >
                {x.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mb-2.5 text-xs text-muted">{v.label}</div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[17px] font-semibold">{inr(v.price)}</span>
            {off > 0 && <span className="text-xs text-muted line-through">{inr(v.mrp)}</span>}
            {off > 0 && <span className="hidden text-xs font-semibold text-chilli sm:inline">{off}% off</span>}
          </div>
          <div className={`text-xs ${few != null ? "font-semibold text-chilli" : "text-muted"}`}>{few != null ? `Only ${few} left` : dispatch}</div>
        </div>
        {soldOut ? (
          <span className="text-xs font-medium text-muted">Sold out</span>
        ) : (
          <QuickAdd variantId={v.id} />
        )}
      </div>
    </div>
  );
}
