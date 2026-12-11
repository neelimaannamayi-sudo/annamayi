/**
 * DTDC delivery pricing. DTDC has no public price API: what you pay is set by your contract's rate card,
 * so the card lives here and can be overridden from the environment without a code change.
 *
 *   DTDC_RATES="local:45/25,regional:55/30,metro:65/35,national:75/40,special:95/55"
 *     zone:first-500g/each-extra-500g, in ₹, including fuel surcharge and GST as you want customers to see them
 *   DTDC_COD="40/1.5"      COD charge: ₹40 or 1.5% of the parcel value, whichever is higher
 *
 * The defaults below are placeholders in the usual range for a small-business B2C account.
 * Replace them with the figures on your DTDC rate card before going live.
 */

export type Zone = "local" | "regional" | "metro" | "national" | "special";

export const ZONE_LABEL: Record<Zone, string> = {
  local: "Within city",
  regional: "Within region",
  metro: "Metro city",
  national: "Rest of India",
  special: "North-East, J&K & islands",
};

/** Typical DTDC transit days by zone, used for the delivery estimate shown at checkout. */
export const ZONE_DAYS: Record<Zone, [number, number]> = {
  local: [1, 2], regional: [2, 3], metro: [2, 4], national: [4, 6], special: [6, 9],
};

export type Slab = { first: number; extra: number };
export type RateCard = Record<Zone, Slab> & { cod: { min: number; pct: number } };

export const DEFAULT_RATES: RateCard = {
  local: { first: 45, extra: 25 },
  regional: { first: 55, extra: 30 },
  metro: { first: 65, extra: 35 },
  national: { first: 75, extra: 40 },
  special: { first: 95, extra: 55 },
  cod: { min: 40, pct: 1.5 },
};

const ZONES = Object.keys(ZONE_LABEL) as Zone[];

/** Reads DTDC_RATES / DTDC_COD over the defaults. Bad entries are ignored (and logged), never fatal. */
export function rateCard(env: Record<string, string | undefined> = process.env): RateCard {
  const card: RateCard = structuredClone(DEFAULT_RATES);
  for (const part of (env.DTDC_RATES ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z]+)\s*:\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/i);
    const zone = m?.[1].toLowerCase() as Zone | undefined;
    if (m && zone && ZONES.includes(zone)) card[zone] = { first: Number(m[2]), extra: Number(m[3]) };
    else console.warn(`[dtdc] ignoring DTDC_RATES entry "${part}" (expected e.g. national:75/40)`);
  }
  const cod = (env.DTDC_COD ?? "").match(/^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/);
  if (cod) card.cod = { min: Number(cod[1]), pct: Number(cod[2]) };
  else if (env.DTDC_COD) console.warn(`[dtdc] ignoring DTDC_COD "${env.DTDC_COD}" (expected e.g. 40/1.5)`);
  return card;
}

/** True when the shop is still on the placeholder card (shown as a note at checkout and in the admin). */
export const usingDefaultRates = (env: Record<string, string | undefined> = process.env) => !env.DTDC_RATES;

// Three-digit pincode prefixes of the metro cities DTDC prices as "metro".
const METRO = new Set(["110", "400", "700", "600", "560", "500", "380", "411"]);

/** North-East (78–79), Sikkim (737), J&K and Ladakh (18–19), Andaman & Nicobar (744), Lakshadweep (6825). */
const isSpecial = (p: string) => /^(78|79|18|19)/.test(p) || p.startsWith("737") || p.startsWith("744") || p.startsWith("6825");

/** Postal circle (roughly a state) from the first two digits of a pincode. */
const CIRCLES: [string, number, number][] = [
  ["Delhi", 11, 11], ["Haryana", 12, 13], ["Punjab", 14, 16], ["Himachal", 17, 17], ["J&K", 18, 19], ["UP & Uttarakhand", 20, 28],
  ["Rajasthan", 30, 34], ["Gujarat", 36, 39], ["Maharashtra & Goa", 40, 44], ["MP", 45, 48], ["Chhattisgarh", 49, 49],
  ["Telangana", 50, 50], ["Andhra Pradesh", 51, 53], ["Karnataka", 56, 59], ["Tamil Nadu", 60, 64], ["Kerala", 67, 69],
  ["West Bengal", 70, 74], ["Odisha", 75, 77], ["Assam", 78, 78], ["North East", 79, 79], ["Bihar & Jharkhand", 80, 85],
];
export const circleOf = (pin: string) => {
  const n = Number(pin.slice(0, 2));
  return CIRCLES.find(([, a, b]) => n >= a && n <= b)?.[0] ?? pin.slice(0, 2);
};

/**
 * DTDC-style zone from two pincodes: same sorting district (first three digits, roughly a city),
 * same postal circle (roughly a state), a metro city, special areas, or the rest of India.
 */
export function zoneFor(from: string, to: string): Zone {
  if (isSpecial(to)) return "special";
  if (from.slice(0, 3) === to.slice(0, 3)) return "local";
  if (circleOf(from) === circleOf(to)) return "regional";
  if (METRO.has(to.slice(0, 3))) return "metro";
  return "national";
}

/** DTDC bills in 500 g slabs. */
export const slabs = (weightKg: number) => Math.max(1, Math.ceil(Math.round(weightKg * 1000) / 500));

export function codCharge(value: number, card: RateCard = rateCard()) {
  return Math.round(Math.max(card.cod.min, (value * card.cod.pct) / 100));
}

/** What one DTDC parcel costs, in whole rupees. */
export function dtdcPrice(r: { from: string; to: string; weightKg: number; value: number; cod: boolean }, card: RateCard = rateCard()) {
  const zone = zoneFor(r.from, r.to);
  const s = card[zone];
  const freight = s.first + s.extra * (slabs(r.weightKg) - 1);
  const cod = r.cod ? codCharge(r.value, card) : 0;
  return { zone, freight: Math.round(freight), cod, total: Math.round(freight) + cod, days: ZONE_DAYS[zone] };
}
