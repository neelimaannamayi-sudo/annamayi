import { isDeliveredStatus, type TrackEvent, type TrackResult, type TrackingProvider } from "./tracking.ts";

/**
 * DTDC tracking adapter (DTDC's "JSON consignment tracking" API on blktracksvc.dtdc.com).
 * DTDC gives business customers either a ready tracking token ("<customer>_trk_json:<key>")
 * or a username and password that are exchanged for one. Ask your DTDC account manager for tracking API access.
 *
 * Not yet tested against a live account: check field names on first run.
 */
/** DTDC_API_BASE can point at DTDC's staging server while testing. */
const BASE = (process.env.DTDC_API_BASE || "https://blktracksvc.dtdc.com/dtdc-api").replace(/\/$/, "");

type Creds = { token?: string; username?: string; password?: string };

type Header = {
  strShipmentNo?: string; strStatus?: string; strStatusTransOn?: string; strStatusTransTime?: string;
  strExpectedDeliveryDate?: string; strOrigin?: string; strDestination?: string; strRemarks?: string;
};
type Detail = { strAction?: string; strOrigin?: string; strDestination?: string; strActionDate?: string; strActionTime?: string; sTrRemarks?: string };
type Body = { statusFlag?: boolean; status?: string; trackHeader?: Header; trackDetails?: Detail[]; errorDetails?: unknown };

let cached: { token: string; until: number } | null = null;

async function login(username: string, password: string): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const qs = new URLSearchParams({ username, password });
  const res = await fetch(`${BASE}/api/dtdc/authenticate?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`DTDC login failed (${res.status})`);
  const text = (await res.text()).trim();
  let token = text;
  try {
    const j = JSON.parse(text) as string | { token?: string; access_token?: string; key?: string };
    token = typeof j === "string" ? j : j.token ?? j.access_token ?? j.key ?? "";
  } catch { /* plain-text token */ }
  if (!token) throw new Error("DTDC login returned no token");
  cached = { token, until: Date.now() + 12 * 3600 * 1000 };
  return token;
}

/** DTDC dates come as "11122026" (ddMMyyyy) and times as "1530" (HHmm); turns them into "11 Dec 2026, 15:30". */
export function dtdcWhen(date?: string, time?: string): string {
  const d = String(date ?? "").trim(), t = String(time ?? "").trim();
  const m = /^(\d{2})(\d{2})(\d{4})$/.exec(d);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = m ? `${Number(m[1])} ${months[Number(m[2]) - 1] ?? m[2]} ${m[3]}` : d;
  const tm = /^(\d{2}):?(\d{2})/.exec(t);
  return [day, tm ? `${tm[1]}:${tm[2]}` : t].filter(Boolean).join(", ");
}

/** Shapes DTDC's response for the dashboard. Exported for tests. */
export function parseDtdc(body: Body): TrackResult {
  const h = body.trackHeader;
  if (!body.statusFlag || !h?.strStatus) {
    const e = body.errorDetails;
    const msg = Array.isArray(e) ? e.map((x) => (x as { value?: string }).value ?? "").filter(Boolean).join(" ") : typeof e === "string" ? e : "";
    return { ok: false, error: msg || "DTDC has no tracking for this number yet. New bookings can take a few hours to show." };
  }
  const events: TrackEvent[] = (body.trackDetails ?? []).map((d) => ({
    at: dtdcWhen(d.strActionDate, d.strActionTime),
    action: String(d.strAction ?? "").trim(),
    place: String(d.strOrigin || d.strDestination || "").trim(),
    remarks: String(d.sTrRemarks ?? "").trim() || undefined,
  })).reverse(); // newest first
  return {
    ok: true,
    status: h.strStatus.trim(),
    delivered: isDeliveredStatus(h.strStatus),
    at: dtdcWhen(h.strStatusTransOn, h.strStatusTransTime) || undefined,
    expected: h.strExpectedDeliveryDate ? dtdcWhen(h.strExpectedDeliveryDate) : undefined,
    events,
  };
}

export function dtdcTracker(creds: Creds): TrackingProvider {
  return {
    id: "dtdc",
    name: "DTDC",
    async track(cn: string): Promise<TrackResult> {
      try {
        const token = creds.token || (await login(creds.username!, creds.password!));
        const params = { trkType: "cnno", strcnno: cn, addtnlDtl: "Y" };
        const res = await fetch(`${BASE}/rest/JSONCnTrk/getTrackDetails?${new URLSearchParams(params)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Access-Token": token },
          body: JSON.stringify(params),
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        });
        if (res.status === 401 || res.status === 403) {
          cached = null;
          return { ok: false, error: "DTDC didn't accept the tracking credentials. Check DTDC_TRACKING_TOKEN (or username and password) in .env.local." };
        }
        if (!res.ok) return { ok: false, error: `DTDC tracking is not responding (${res.status}). Try again in a few minutes.` };
        return parseDtdc((await res.json()) as Body);
      } catch (e) {
        return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "DTDC took too long to answer. Try again." : `Couldn't reach DTDC: ${e instanceof Error ? e.message : e}` };
      }
    },
  };
}
