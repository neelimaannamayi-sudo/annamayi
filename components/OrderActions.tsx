"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { ExternalLink, FileText, Loader2, RefreshCw, Truck, Undo2 } from "lucide-react";
import { orderAction, type OrderActionState } from "@/lib/order-actions.ts";

type Props = {
  id: number; status: string; awb: string | null; courier: string | null;
  canBook: boolean; canTrack: boolean; pickupProblem: string | null; trackUrl: string | null;
};

const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-60";

function Go({ value, className, children, confirm }: { value: string; className: string; children: React.ReactNode; confirm?: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("do") === value;
  return (
    <button name="do" value={value} disabled={pending} className={`${btn} ${className}`}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {mine && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

/**
 * Accept → book DTDC pickup (or type in the number from a DTDC counter slip) → print label → track → delivered, for one order.
 */
export default function OrderActions({ id, status, awb, courier, canBook, canTrack, pickupProblem, trackUrl }: Props) {
  const [state, run] = useActionState<OrderActionState, FormData>(orderAction, null);
  const [typing, setTyping] = useState(false);
  useEffect(() => { if (state?.ok) setTyping(false); }, [state]);
  if (status === "cancelled") return null;
  const open = status === "new" || status === "accepted";
  const booked = courier === "dtdc"; // booked through the site's DTDC account (label and pickup cancel available)
  const shipped = status === "dispatched" || status === "delivered";

  return (
    <form action={run} className="border-t border-clay px-5 py-3">
      <input type="hidden" name="id" value={id} />
      {typing ? (
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`awb-${id}`}>DTDC consignment number</label>
          <input id={`awb-${id}`} name="awb" defaultValue={awb ?? ""} required maxLength={30} autoFocus placeholder="DTDC consignment number"
            className="h-9 w-60 rounded-full border border-clay px-4 font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case" />
          <Go value="ship" className="bg-ink text-white"><Truck className="h-4 w-4" /> {status === "dispatched" ? "Save number" : "Mark shipped"}</Go>
          <button type="button" onClick={() => setTyping(false)} className={`${btn} text-muted hover:text-ink`}>Back</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {status === "new" && <Go value="accept" className="bg-leaf text-white">Accept order</Go>}
          {open && !awb && canBook && !pickupProblem && (
            <Go value="book" className="bg-chilli text-white hover:bg-chilli-deep"><Truck className="h-4 w-4" /> Book DTDC pickup</Go>
          )}
          {open && !awb && (
            <button type="button" onClick={() => setTyping(true)} className={`${btn} ${canBook && !pickupProblem ? "border border-clay" : "bg-ink text-white"}`}>
              <Truck className="h-4 w-4" /> {canBook && !pickupProblem ? "Booked at DTDC? Enter number" : "Mark shipped (DTDC)"}
            </button>
          )}
          {awb && status === "dispatched" && booked && (
            <a href={`/api/orders/${id}/label`} target="_blank" rel="noopener" className={`${btn} bg-ink text-white`}><FileText className="h-4 w-4" /> Print label</a>
          )}
          {awb && shipped && (canTrack
            ? <Go value="track" className="border border-ink"><RefreshCw className="h-4 w-4" /> Check DTDC status</Go>
            : trackUrl && <a href={trackUrl} target="_blank" rel="noopener" className={`${btn} border border-ink`}><ExternalLink className="h-4 w-4" /> Track on DTDC</a>
          )}
          {status === "dispatched" && <Go value="delivered" className="bg-leaf text-white">Mark delivered</Go>}
          {status === "delivered" && <Go value="not-delivered" className="text-muted hover:text-ink"><Undo2 className="h-4 w-4" /> Not delivered</Go>}
          {awb && status === "dispatched" && !booked && (
            <button type="button" onClick={() => setTyping(true)} className={`${btn} text-muted hover:text-ink`}>Edit DTDC number</button>
          )}
          {awb && status === "dispatched" && booked && (
            <Go value="cancel-shipment" className="border border-clay text-ink-soft" confirm="Cancel the DTDC booking? Only works before the parcel is picked up.">Cancel pickup</Go>
          )}
          {open && !awb && (
            <Go value="cancel" className="ml-auto border border-chilli text-chilli" confirm="Cancel this order? Stock goes back on sale.">Cancel order</Go>
          )}
        </div>
      )}
      {open && !awb && !typing && (!canBook || pickupProblem) && (
        <p className="mt-2 text-xs text-muted">{pickupProblem ?? "Booking pickups from here turns on once DTDC_API_KEY and DTDC_CUSTOMER_CODE are set. Until then, book at DTDC and enter the consignment number."}</p>
      )}
      {state?.ok && <p className="mt-2 text-sm text-leaf">{state.ok}</p>}
      {state?.error && <p className="mt-2 text-sm text-chilli">{state.error}</p>}
    </form>
  );
}
