"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { setVariantStock } from "@/lib/brand-actions.ts";
import type { Variant } from "@/lib/data.ts";

type S = { inStock: boolean; stock: string; saved: string };

/**
 * Quick stock controls for each size on the kitchen's product list:
 * an in-stock switch, plus an optional "left" count (blank = no limit) saved when you leave the box.
 */
export default function StockSwitches({ variants }: { variants: Variant[] }) {
  const [state, setState] = useState<Record<string, S>>(() =>
    Object.fromEntries(variants.map((v) => {
      const n = v.stock == null ? "" : String(v.stock);
      return [v.id, { inStock: v.inStock !== false, stock: n, saved: n }];
    })),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const patch = (id: string, p: Partial<S>) => setState((s) => ({ ...s, [id]: { ...s[id], ...p } }));

  const flip = (id: string) => {
    const next = !state[id].inStock;
    patch(id, { inStock: next });
    setError(null);
    start(async () => {
      const r = await setVariantStock(Number(id), { inStock: next }).catch(() => ({ ok: false }));
      if (!r.ok) { patch(id, { inStock: !next }); setError("Couldn't save. Try again."); }
    });
  };

  const saveCount = (id: string) => {
    const raw = state[id].stock.trim();
    if (raw === state[id].saved) return;
    const n = raw === "" ? null : Number(raw);
    if (n !== null && !(Number.isInteger(n) && n >= 0 && n <= 100000)) { setError("Enter a whole number, or leave it blank for no limit."); return; }
    setError(null);
    setBusy(id);
    start(async () => {
      const r = await setVariantStock(Number(id), { stock: n }).catch(() => ({ ok: false }));
      setBusy(null);
      if (r.ok) { patch(id, { saved: raw }); setOk(id); setTimeout(() => setOk((x) => (x === id ? null : x)), 1500); }
      else { patch(id, { stock: state[id].saved }); setError("Couldn't save. Try again."); }
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {variants.map((v) => {
          const s = state[v.id];
          const soldOut = s.inStock && s.saved === "0";
          const live = s.inStock && !soldOut;
          return (
            <div key={v.id} className={`inline-flex h-9 items-center gap-2 rounded-full border pr-2 pl-1 text-xs font-semibold ${live ? "border-leaf/40 bg-leaf-soft text-leaf" : "border-clay bg-white text-muted"}`}>
              <button
                type="button"
                role="switch"
                aria-checked={s.inStock}
                aria-label={`${v.label}: ${s.inStock ? "in stock, tap to pause" : "paused, tap to put back in stock"}`}
                onClick={() => flip(v.id)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${s.inStock ? "bg-leaf" : "bg-clay"}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${s.inStock ? "left-[18px]" : "left-0.5"}`} />
              </button>
              <span>{v.label}</span>
              {s.inStock ? (
                <label className="flex items-center gap-1 font-normal text-ink-soft">
                  <input
                    value={s.stock}
                    onChange={(e) => patch(v.id, { stock: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    onBlur={() => saveCount(v.id)}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    inputMode="numeric"
                    placeholder="no limit"
                    aria-label={`How many ${v.label} you can still make. Leave blank for no limit.`}
                    className="h-6 w-16 rounded-md border border-clay bg-white px-1.5 text-center text-xs text-ink focus:border-ink focus:outline-none"
                  />
                  <span className={soldOut ? "font-semibold text-chilli" : ""}>{soldOut ? "sold out" : "left"}</span>
                  {busy === v.id && <Loader2 className="h-3 w-3 animate-spin" />}
                  {ok === v.id && <Check className="h-3 w-3 text-leaf" />}
                </label>
              ) : (
                <span className="font-normal">Paused</span>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs text-chilli">{error}</p>}
    </div>
  );
}
