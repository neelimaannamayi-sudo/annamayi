"use client";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart.tsx";

export default function CartToast() {
  const { lastAdded } = useCart();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!lastAdded) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, [lastAdded]);
  return (
    <div aria-live="polite" className={`fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 transition-all duration-300 md:bottom-6 ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
      {lastAdded && (
        <div className="flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-paper shadow-xl">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-turmeric" />
          <span className="flex-1 truncate">Added <b className="font-semibold">{lastAdded.name}</b></span>
          <Link href="/cart" className="shrink-0 font-semibold text-turmeric hover:underline">View cart</Link>
        </div>
      )}
    </div>
  );
}
