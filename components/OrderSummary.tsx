"use client";
import { inr } from "@/lib/format.ts";
import { useCart } from "@/lib/cart.tsx";

export default function Summary({ extra = 0 }: { extra?: number }) {
  const { totals } = useCart();
  const n = totals.parcels.length;
  return (
    <dl className="mt-5 space-y-3 text-[15px]">
      <Row k={`Items (${totals.items})`} v={inr(totals.subtotal)} />
      {totals.mrpSavings > 0 && <Row k="You save on MRP" v={`−${inr(totals.mrpSavings)}`} green />}
      <Row
        k={`Delivery (${n} ${n === 1 ? "parcel" : "parcels"})${totals.estimated ? ", est." : ""}`}
        v={totals.delivery ? `${totals.estimated ? "~" : ""}${inr(totals.delivery)}` : "Free"}
        green={!totals.delivery}
      />
      {totals.packing > 0 && <Row k="International packing" v={inr(totals.packing)} />}
      {totals.kitchenDiscount > 0 && <Row k="Kitchen offers" v={`−${inr(totals.kitchenDiscount)}`} green />}
      {totals.discount > 0 && <Row k={`Coupon ${totals.coupon?.code}`} v={`−${inr(totals.discount)}`} green />}
      {extra > 0 && <Row k="Cash handling" v={inr(extra)} />}
      <div className="flex items-baseline justify-between border-t border-clay pt-4"><dt className="font-semibold">Total</dt><dd className="font-display text-2xl font-medium">{inr(totals.total + extra)}</dd></div>
    </dl>
  );
}

function Row({ k, v, green }: { k: string; v: string; green?: boolean }) {
  return <div className="flex justify-between gap-3"><dt className="text-ink-soft">{k}</dt><dd className={green ? "font-medium text-leaf" : "font-medium"}>{v}</dd></div>;
}
