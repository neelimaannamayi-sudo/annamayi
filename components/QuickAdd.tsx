"use client";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart.tsx";

export default function QuickAdd({ variantId }: { variantId: string }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { add(variantId); setDone(true); setTimeout(() => setDone(false), 1400); }}
      className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-sm font-semibold transition-colors ${done ? "border-leaf bg-leaf text-white" : "border-ink/15 bg-white text-ink hover:border-chilli hover:bg-chilli hover:text-white"}`}
      aria-label="Add to cart"
    >
      {done ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      {done ? "Added" : "Add"}
    </button>
  );
}
