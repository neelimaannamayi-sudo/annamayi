/* Shipment tracking: what a carrier's tracking API gives back, in one shape for the kitchen dashboard. */

export type TrackEvent = { at: string; action: string; place: string; remarks?: string };

export type TrackResult =
  | { ok: true; status: string; delivered: boolean; at?: string; expected?: string; events: TrackEvent[] }
  | { ok: false; error: string };

export interface TrackingProvider {
  id: string;            // "dtdc"
  name: string;          // "DTDC"
  /** Live status for one consignment number. Never throws: failures come back as { ok: false }. */
  track(consignment: string): Promise<TrackResult>;
}

/** Consignment numbers as kitchens type them: spaces and dashes dropped, upper case, letters and digits only. */
export function cleanConsignment(raw: string): string | null {
  const s = String(raw ?? "").toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{6,20}$/.test(s) ? s : null;
}

/** True when a carrier's status text means the parcel reached the customer (not "undelivered", not returned to us). */
export function isDeliveredStatus(status: string): boolean {
  const s = String(status ?? "").toUpperCase();
  if (!/\bDELIVERED\b/.test(s)) return false;
  return !/UN-?DELIVERED|NOT\s+DELIVERED|NON[\s-]?DELIVER|\bRTO\b|RETURN/.test(s);
}

/** DTDC's public tracking page, for when the API isn't set up. The kitchen pastes the number there. */
export const DTDC_PUBLIC_TRACK_URL = "https://www.dtdc.com/track-your-shipment/";
