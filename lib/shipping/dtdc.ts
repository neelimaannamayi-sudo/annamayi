/**
 * DTDC courier, through DTDC's customer integration APIs (DTDC's platform runs on Shipsy).
 *
 * What DTDC gives a business account (ask your DTDC account manager for these):
 *   DTDC_API_KEY         api-key for booking, labels and cancellation
 *   DTDC_CUSTOMER_CODE   your customer code
 *   DTDC_TRACK_USER / DTDC_TRACK_PASSWORD   tracking API login (or DTDC_TRACK_TOKEN, if DTDC gave you a ready token)
 *   DTDC_SERVICE_TYPE    the service on your contract, e.g. "B2C PRIORITY", "B2C SMART EXPRESS", "GROUND EXPRESS"
 *   DTDC_COMMODITY_ID    the commodity code DTDC assigned for packaged food
 * Set DTDC_SANDBOX=1 to use DTDC's test hosts (no real waybills). DTDC_BOOKING_URL / DTDC_TRACK_URL override the hosts
 * if your account manager gives you different ones.
 *
 * Request and response shapes follow DTDC's customer integration API as used by working integrations;
 * DTDC shares its full API document with account holders. Book one test shipment in the sandbox before going live.
 */
import type { QuoteRequest, ShippingOption, ShippingProvider } from "./types.ts";
import { dtdcPrice, rateCard, ZONE_LABEL } from "./rates.ts";

type Env = Record<string, string | undefined>;

export function dtdcConfig(env: Env = process.env) {
  const sandbox = env.DTDC_SANDBOX === "1";
  return {
    apiKey: env.DTDC_API_KEY ?? "",
    customerCode: env.DTDC_CUSTOMER_CODE ?? "",
    trackUser: env.DTDC_TRACK_USER ?? "",
    trackPassword: env.DTDC_TRACK_PASSWORD ?? "",
    trackToken: env.DTDC_TRACK_TOKEN ?? "",
    serviceType: env.DTDC_SERVICE_TYPE || "B2C PRIORITY",
    commodityId: env.DTDC_COMMODITY_ID ?? "",
    codMode: env.DTDC_COD_MODE || "cash",
    box: parseBox(env.DTDC_BOX_CM),
    sandbox,
    bookingBase: (env.DTDC_BOOKING_URL || (sandbox ? "https://alphademodashboardapi.shipsy.io" : "https://dtdcapi.shipsy.io")).replace(/\/+$/, ""),
    trackBase: (env.DTDC_TRACK_URL || (sandbox ? "https://dtdcstagingapi.dtdc.com/dtdc-tracking-api/dtdc-api" : "https://blktracksvc.dtdc.com/dtdc-api")).replace(/\/+$/, ""),
    pincodeUrl: env.DTDC_PINCODE_URL || "https://smarttrack-ctbsplus.dtdc.com/ratecalapi/PincodeApiCall",
  };
}
export type DtdcConfig = ReturnType<typeof dtdcConfig>;

/** "20x15x12" → box size in cm (default for a couple of jars or cookie packs). */
function parseBox(s?: string) {
  const m = (s ?? "").match(/^\s*(\d+)\s*[x×*]\s*(\d+)\s*[x×*]\s*(\d+)\s*$/i);
  return m ? { l: +m[1], w: +m[2], h: +m[3] } : { l: 20, w: 15, h: 12 };
}

/** Booking needs the API key and customer code; tracking its own login. */
export const dtdcCanBook = (c = dtdcConfig()) => !!(c.apiKey && c.customerCode);
export const dtdcCanTrack = (c = dtdcConfig()) => !!(c.trackToken || (c.trackUser && c.trackPassword));

const TIMEOUT = 8000;
async function call(url: string, init: RequestInit & { timeout?: number } = {}) {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(init.timeout ?? TIMEOUT) });
  return res;
}

/* ───────────── pincode serviceability ───────────── */

export type Serviceability = { serviceable: boolean; cod: boolean } | null;

const svcCache = new Map<string, { at: number; v: Serviceability }>();

/** Reads DTDC's pincode response. Returns null when the answer can't be understood. */
export function parseServiceability(body: unknown): Serviceability {
  const b = body as { ZIPCODE_RESP?: { MESSAGE?: string; SERV_COD?: string }[]; SERV_LIST?: Record<string, string>[] } | null;
  const zip = b?.ZIPCODE_RESP?.[0];
  const list = b?.SERV_LIST?.[0];
  if (!zip && !list) return null;
  if (zip?.MESSAGE && !/success/i.test(zip.MESSAGE)) return { serviceable: false, cod: false };
  const yes = (v?: string) => /^(y|yes)$/i.test(String(v ?? "").trim());
  const no = (v?: string) => /^(n|no)$/i.test(String(v ?? "").trim());
  const b2c = list?.b2C_SERVICEABLE;
  const serviceable = b2c !== undefined ? yes(b2c) : !no(zip?.SERV_COD) ;
  const codFlag = list?.b2C_COD_Serviceable ?? list?.COD_Serviceable ?? zip?.SERV_COD;
  return { serviceable, cod: serviceable && (codFlag === undefined ? true : yes(codFlag)) };
}

/**
 * Can DTDC pick up at `from` and deliver to `to`? Cached for 12 hours.
 * Returns null if DTDC couldn't be asked; callers then allow the order (booking will confirm).
 */
export async function serviceability(from: string, to: string, c = dtdcConfig()): Promise<Serviceability> {
  const key = `${from}:${to}`;
  const hit = svcCache.get(key);
  if (hit && Date.now() - hit.at < 12 * 3600_000) return hit.v;
  try {
    const res = await call(c.pincodeUrl, {
      method: "POST", timeout: 5000,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orgPincode: from, desPincode: to }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const v = parseServiceability(await res.json().catch(() => null));
    if (v) svcCache.set(key, { at: Date.now(), v });
    return v;
  } catch (e) {
    console.warn(`[dtdc] pincode check ${from}→${to} failed: ${(e as Error).message}`);
    return null;
  }
}

/* ───────────── checkout quotes ───────────── */

export const dtdcServiceName = (c = dtdcConfig()) =>
  "DTDC " + c.serviceType.toLowerCase().replace(/_/g, " ").replace(/\bb2c\b/, "").trim().replace(/\b\w/g, (x) => x.toUpperCase());

const etaText = ([a, b]: [number, number]) => `${a}–${b} days`;

export const dtdcProvider: ShippingProvider = {
  id: "dtdc",
  name: "DTDC",
  mode: "courier",
  async quote(r: QuoteRequest): Promise<ShippingOption[]> {
    const c = dtdcConfig();
    const svc = await serviceability(r.pickupPincode, r.dropPincode, c);
    if (svc && (!svc.serviceable || (r.cod && !svc.cod))) return [];
    const p = dtdcPrice({ from: r.pickupPincode, to: r.dropPincode, weightKg: r.weightKg, value: r.declaredValue, cod: r.cod }, rateCard());
    return [{
      id: "dtdc",
      provider: "DTDC",
      carrier: dtdcServiceName(c),
      price: p.total,
      etaDays: p.days[1],
      etaText: etaText(p.days),
      note: `${ZONE_LABEL[p.zone]}${p.cod ? ` · includes ₹${p.cod} COD charge` : ""}`,
    }];
  },
};

/* ───────────── booking ───────────── */

export type Party = { name: string; phone: string; line1: string; line2?: string; pincode: string; city: string; state: string };

export type BookingInput = {
  reference: string;       // our order reference, shown on DTDC's side
  from: Party;
  to: Party;
  weightKg: number;
  declaredValue: number;
  codAmount: number;       // 0 for prepaid
  description: string;
};

const s = (v: unknown, max = 200) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** The JSON DTDC's softdata API expects for one consignment. Exported for tests. */
export function bookingBody(b: BookingInput, c: DtdcConfig) {
  const party = (p: Party) => ({
    name: s(p.name, 100), phone: s(p.phone, 15), alternate_phone: "",
    address_line_1: s(p.line1), address_line_2: s(p.line2 ?? ""), pincode: s(p.pincode, 6), city: s(p.city, 80), state: s(p.state, 60),
  });
  return {
    consignments: [{
      customer_code: c.customerCode,
      service_type_id: c.serviceType,
      load_type: "NON-DOCUMENT",
      consignment_type: "Forward",
      dimension_unit: "cm",
      length: String(c.box.l), width: String(c.box.w), height: String(c.box.h),
      weight_unit: "kg",
      weight: String(Math.max(0.1, Math.round(b.weightKg * 100) / 100)),
      declared_value: String(Math.round(b.declaredValue)),
      eway_bill: "", invoice_number: b.reference, invoice_date: new Date().toISOString().slice(0, 10),
      num_pieces: "1",
      origin_details: party(b.from),
      destination_details: party(b.to),
      customer_reference_number: s(b.reference, 50),
      cod_collection_mode: b.codAmount > 0 ? c.codMode : "",
      cod_amount: b.codAmount > 0 ? String(Math.round(b.codAmount)) : "",
      commodity_id: c.commodityId,
      description: s(b.description, 249),   // DTDC refuses 250 characters or more
      reference_number: "",
    }],
  };
}

export class DtdcError extends Error {}

/** Reads the AWB out of DTDC's booking response, or throws with DTDC's own reason. Exported for tests. */
export function readBooking(body: unknown): string {
  const b = body as { status?: string; message?: string; data?: { success?: boolean; reference_number?: string; message?: string; reason?: string }[] } | null;
  const d = b?.data?.[0];
  if (!d) throw new DtdcError(b?.message ? `DTDC: ${b.message}` : "DTDC didn't return a waybill.");
  if (d.success === false || !d.reference_number) throw new DtdcError(`DTDC refused the booking: ${d.message || d.reason || "no reason given"}`);
  return d.reference_number;
}

/** Books a pickup with DTDC and returns the AWB (waybill) number. */
export async function bookShipment(b: BookingInput, c = dtdcConfig()): Promise<string> {
  if (!dtdcCanBook(c)) throw new DtdcError("DTDC isn't connected yet. Add DTDC_API_KEY and DTDC_CUSTOMER_CODE to the environment.");
  const res = await call(`${c.bookingBase}/api/customer/integration/consignment/softdata`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": c.apiKey },
    body: JSON.stringify(bookingBody(b, c)),
    timeout: 20000,
  });
  const text = await res.text();
  if (!res.ok) throw new DtdcError(`DTDC booking failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new DtdcError("DTDC sent an unreadable reply to the booking."); }
  return readBooking(json);
}

/** The 4×6 shipping label for an AWB, as PDF bytes. */
export async function shippingLabel(awb: string, c = dtdcConfig()): Promise<ArrayBuffer> {
  if (!dtdcCanBook(c)) throw new DtdcError("DTDC isn't connected yet.");
  const qs = new URLSearchParams({ reference_number: awb, label_code: process.env.DTDC_LABEL_CODE || "SHIP_LABEL_4X6", label_format: "pdf" });
  const res = await call(`${c.bookingBase}/api/customer/integration/consignment/shippinglabel/stream?${qs}`, {
    headers: { "Content-Type": "application/json", "api-key": c.apiKey },
    timeout: 20000,
  });
  if (!res.ok || (res.headers.get("content-type") ?? "").includes("json")) {
    const t = await res.text().catch(() => "");
    throw new DtdcError(`DTDC couldn't make the label (HTTP ${res.status}): ${t.slice(0, 200)}`);
  }
  return res.arrayBuffer();
}

/** Cancels a booked consignment that hasn't been picked up yet. */
export async function cancelShipment(awb: string, c = dtdcConfig()): Promise<void> {
  if (!dtdcCanBook(c)) throw new DtdcError("DTDC isn't connected yet.");
  const res = await call(`${c.bookingBase}/api/customer/integration/consignment/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": c.apiKey },
    body: JSON.stringify({ AWBNo: [awb], customerCode: c.customerCode }),
  });
  const text = await res.text();
  if (!res.ok) throw new DtdcError(`DTDC cancellation failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  let body: { success?: boolean; failures?: { message?: string; reason?: string }[] } = {};
  try { body = JSON.parse(text); } catch { /* some accounts reply with plain text on success */ }
  if (body.success === false || body.failures?.length) {
    const f = body.failures?.[0];
    throw new DtdcError(`DTDC couldn't cancel ${awb}: ${f?.message || f?.reason || "it may already be picked up"}`);
  }
}

/* ───────────── tracking ───────────── */

/** DTDC's public tracking page for a consignment, for kitchens and customers when the tracking API isn't connected. */
export const dtdcTrackUrl = (awb: string) => `https://www.dtdc.in/trace.asp?strCnno=${encodeURIComponent(awb)}`;

/** A consignment number as typed from a DTDC booking slip: spaces and dashes dropped, upper case, 6 to 20 letters or digits. */
export function cleanAwb(raw: unknown): string | null {
  const v = String(raw ?? "").toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{6,20}$/.test(v) ? v : null;
}

export type TrackEvent = { at: string; action: string; place: string };
export type Tracking = { status: string; delivered: boolean; returned: boolean; events: TrackEvent[] };

let trackToken: { token: string; base: string } | null = null;

async function token(c: DtdcConfig, fresh = false): Promise<string> {
  if (c.trackToken) return c.trackToken;
  if (!fresh && trackToken?.base === c.trackBase) return trackToken.token;
  const qs = new URLSearchParams({ username: c.trackUser, password: c.trackPassword });
  const res = await call(`${c.trackBase}/api/dtdc/authenticate?${qs}`);
  const text = (await res.text()).trim();
  if (!res.ok || !text) throw new DtdcError(`DTDC tracking login failed (HTTP ${res.status}).`);
  let t = text;
  try { const j = JSON.parse(text); t = typeof j === "string" ? j : j?.data?.token ?? j?.token ?? j?.access_token ?? text; } catch { /* plain-text token */ }
  trackToken = { token: t, base: c.trackBase };
  return t;
}

/** Turns DTDC's tracking reply into our shape. Exported for tests. */
export function readTracking(body: unknown): Tracking | null {
  const b = body as {
    trackHeader?: { strStatus?: string };
    trackDetails?: { strAction?: string; strActionDate?: string; strActionTime?: string; strOrigin?: string; strDestination?: string }[];
  } | null;
  if (!b?.trackHeader && !b?.trackDetails) return null;
  const events = (b.trackDetails ?? []).map((d) => ({
    at: [fmtDate(d.strActionDate), fmtTime(d.strActionTime)].filter(Boolean).join(" "),
    action: s(d.strAction, 120),
    place: s(d.strOrigin || d.strDestination, 80),
  }));
  const status = s(b.trackHeader?.strStatus || events.at(-1)?.action || "Booked", 120);
  const returned = /\b(rto|return(ed)? to origin)\b/i.test(status);
  const delivered = !returned && /deliver/i.test(status) && !/(un|not|non)[- ]?deliver|out for deliver|attempt/i.test(status);
  return { status, delivered, returned, events };
}

// DTDC sends dates as DDMMYYYY and times as HHMM.
const fmtDate = (d?: string) => (d && /^\d{8}$/.test(d) ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : s(d, 20));
const fmtTime = (t?: string) => (t && /^\d{4}$/.test(t) ? `${t.slice(0, 2)}:${t.slice(2)}` : s(t, 10));

export async function trackShipment(awb: string, c = dtdcConfig()): Promise<Tracking> {
  if (!dtdcCanTrack(c)) throw new DtdcError("DTDC tracking isn't connected yet. Add DTDC_TRACK_USER and DTDC_TRACK_PASSWORD (or DTDC_TRACK_TOKEN).");
  for (const fresh of [false, true]) {
    const res = await call(`${c.trackBase}/rest/JSONCnTrk/getTrackDetails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Access-Token": await token(c, fresh) },
      body: JSON.stringify({ trkType: "cnno", strcnno: awb, addtnlDtl: "Y" }),
    });
    if ((res.status === 401 || res.status === 403) && !fresh && !c.trackToken) continue; // token expired: log in again once
    if (!res.ok) throw new DtdcError(`DTDC tracking failed (HTTP ${res.status}).`);
    const t = readTracking(await res.json().catch(() => null));
    if (!t) throw new DtdcError("DTDC has no tracking for this waybill yet.");
    return t;
  }
  throw new DtdcError("DTDC tracking login was refused.");
}
