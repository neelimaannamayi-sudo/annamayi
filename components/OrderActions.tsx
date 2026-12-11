"use client";

import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, Truck, Undo2, X } from "lucide-react";
import { acceptOrder, cancelOrder, checkDtdc, markShipped, setDelivered, type TrackAnswer } from "@/lib/order-actions.ts";
import { NEXT } from "@/lib/order-filters.ts";
import { DTDC_PUBLIC_TRACK_URL } from "@/lib/shipping/tracking.ts";

type Props = {
  id: number; status: string; trackingNo: string | null; trackingStatus: string | null; checkedAt: string | null;
  /** True when DTDC API credentials are set, so "Check status" asks DTDC live. */
  live: boolean;
};

const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-50";

/** The kitchen's controls for one order: accept, cancel, ship with a DTDC number, delivered or not, and DTDC tracking. */
export default function OrderActions({ id, status, trackingNo, trackingStatus, checkedAt, live }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [shipping, setShipping] = useState(false);
  const [cn, setCn] = useState(trackingNo ?? "");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [track, setTrack] = useState<TrackAnswer | null>(null);
  const [copied, setCopied] = useState(false);
  const can = NEXT[status] ?? [];

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn().catch(() => ({ ok: false, error: "Couldn't save. Check your connection and try again." }));
      if (!r.ok) setError(r.error ?? "Couldn't save. Try again.");
      else after?.();
    });
  };

  const check = () => {
    setError(null);
    start(async () => {
      const r = await checkDtdc(id).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Try again." }));
      setTrack(r);
    });
  };

  const copy = async () => {
    if (!trackingNo) return;
    try { await navigator.clipboard.writeText(trackingNo); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <div className="border-t border-clay px-5 py-4 text-sm">
      {trackingNo && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold"><Truck className="h-4 w-4" /> DTDC <span className="font-mono">{trackingNo}</span></span>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
          </button>
          {trackingStatus && !track && (
            <span className="text-ink-soft">Last DTDC status: <b>{trackingStatus}</b>{checkedAt && <span className="text-muted"> · checked {checkedAt}</span>}</span>
          )}
        </div>
      )}

      {track && <TrackView t={track} trackingNo={trackingNo} />}

      {shipping ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); run(() => markShipped(id, cn), () => setShipping(false)); }}
        >
          <label className="sr-only" htmlFor={`cn-${id}`}>DTDC consignment number</label>
          <input
            id={`cn-${id}`} value={cn} onChange={(e) => setCn(e.target.value)} autoFocus required maxLength={30}
            placeholder="DTDC consignment number" className="h-9 w-60 rounded-full border border-clay px-4 font-mono uppercase placeholder:font-sans placeholder:normal-case"
          />
          <button disabled={pending} className={`${btn} bg-ink text-paper hover:bg-ink-soft`}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />} {status === "dispatched" ? "Save number" : "Mark shipped"}
          </button>
          <button type="button" onClick={() => { setShipping(false); setCn(trackingNo ?? ""); }} className={`${btn} text-muted hover:text-ink`}>Cancel</button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {can.includes("accept") && (
            <button disabled={pending} onClick={() => run(() => acceptOrder(id))} className={`${btn} bg-leaf text-white hover:opacity-90`}><Check className="h-4 w-4" /> Accept</button>
          )}
          {can.includes("ship") && (
            <button disabled={pending} onClick={() => setShipping(true)} className={status === "dispatched" ? `${btn} text-muted hover:text-ink` : `${btn} bg-ink text-paper hover:bg-ink-soft`}>
              <Truck className="h-4 w-4" /> {status === "dispatched" ? "Edit DTDC number" : "Mark shipped (DTDC)"}
            </button>
          )}
          {can.includes("track") && trackingNo && (
            live ? (
              <button disabled={pending} onClick={check} className={`${btn} border border-ink hover:bg-ink hover:text-paper`}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Check DTDC status
              </button>
            ) : (
              <a href={DTDC_PUBLIC_TRACK_URL} target="_blank" rel="noreferrer" onClick={copy} className={`${btn} border border-ink hover:bg-ink hover:text-paper`} title="Opens DTDC's tracking page. The number is copied so you can paste it there.">
                <ExternalLink className="h-4 w-4" /> Track on DTDC
              </a>
            )
          )}
          {can.includes("deliver") && (
            <button disabled={pending} onClick={() => run(() => setDelivered(id, true))} className={`${btn} bg-leaf text-white hover:opacity-90`}><Check className="h-4 w-4" /> Mark delivered</button>
          )}
          {can.includes("undeliver") && (
            <button disabled={pending} onClick={() => run(() => setDelivered(id, false))} className={`${btn} text-muted hover:text-ink`}><Undo2 className="h-4 w-4" /> Not delivered</button>
          )}
          {can.includes("cancel") && (
            confirmCancel ? (
              <span className="inline-flex items-center gap-2">
                <span className="text-chilli">Cancel this order?</span>
                <button disabled={pending} onClick={() => run(() => cancelOrder(id), () => setConfirmCancel(false))} className={`${btn} bg-chilli text-white hover:bg-chilli-deep`}>Yes, cancel</button>
                <button onClick={() => setConfirmCancel(false)} className={`${btn} text-muted hover:text-ink`}>No</button>
              </span>
            ) : (
              <button disabled={pending} onClick={() => setConfirmCancel(true)} className={`${btn} text-chilli hover:bg-chilli/10`}><X className="h-4 w-4" /> Cancel order</button>
            )
          )}
          {pending && !shipping && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
        </div>
      )}
      {!live && can.includes("track") && trackingNo && (
        <p className="mt-2 text-xs text-muted">Live DTDC status needs DTDC tracking API access. Until then, the number is copied and DTDC&apos;s tracking page opens.</p>
      )}
      {error && <p className="mt-2 text-chilli">{error}</p>}
    </div>
  );
}

function TrackView({ t, trackingNo }: { t: TrackAnswer; trackingNo: string | null }) {
  if (!t.ok) {
    return (
      <div className="mb-3 rounded-xl bg-chilli/10 px-4 py-3 text-chilli">
        {t.error}{" "}
        {trackingNo && <a href={DTDC_PUBLIC_TRACK_URL} target="_blank" rel="noreferrer" className="font-semibold underline">Open DTDC tracking</a>}
      </div>
    );
  }
  return (
    <div className={`mb-3 rounded-xl px-4 py-3 ${t.delivered ? "bg-leaf-soft" : "bg-sky-50"}`}>
      <p>
        <b>{t.delivered ? "Delivered" : "Not delivered yet"}</b> · DTDC says <b>{t.status}</b>{t.at && <span className="text-muted"> ({t.at})</span>}
        {!t.delivered && t.expected && <span className="text-muted"> · expected {t.expected}</span>}
      </p>
      {t.delivered && <p className="mt-1 text-xs text-leaf">Order marked delivered.</p>}
      {t.events.length > 0 && (
        <ol className="mt-2 space-y-1 border-l-2 border-clay pl-3 text-xs text-ink-soft">
          {t.events.slice(0, 6).map((e, i) => (
            <li key={i}><b className="text-ink">{e.action}</b>{e.place && ` · ${e.place}`} <span className="text-muted">{e.at}</span>{e.remarks && <span> · {e.remarks}</span>}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
