import { sameCity } from "../delivery.ts";
import type { QuoteRequest, ShippingOption, ShippingProvider } from "./types.ts";

/** Rough zone from pincode prefixes: same district, same postal circle, or national. */
function zone(a: string, b: string): "local" | "regional" | "national" {
  if (sameCity(a, b)) return "local";
  if (a[0] === b[0]) return "regional";
  return "national";
}

const couriers = [
  { slug: "amazon-shipping", name: "Amazon Shipping", base: 42, perKg: 34, days: { local: 1, regional: 2, national: 4 } },
  { slug: "delhivery-surface", name: "Delhivery Surface", base: 38, perKg: 30, days: { local: 2, regional: 3, national: 5 } },
  { slug: "bluedart-air", name: "Blue Dart Air", base: 72, perKg: 58, days: { local: 1, regional: 1, national: 2 } },
  { slug: "xpressbees", name: "Xpressbees", base: 36, perKg: 32, days: { local: 2, regional: 3, national: 5 } },
];

const eta = (d: number) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : `${d} days`);

/** Stand-in for Shiprocket's serviceability API, so checkout works without credentials. */
export const mockShiprocket: ShippingProvider = {
  id: "shiprocket",
  name: "Shiprocket",
  mode: "courier",
  async quote(r: QuoteRequest): Promise<ShippingOption[]> {
    const z = zone(r.pickupPincode, r.dropPincode);
    const mult = z === "local" ? 0.8 : z === "regional" ? 1 : 1.35;
    const slabs = Math.max(1, Math.ceil(r.weightKg / 0.5));
    return couriers.map((c) => {
      const days = c.days[z];
      return {
        id: `shiprocket:${c.slug}`,
        provider: "Shiprocket",
        carrier: c.name,
        price: Math.round((c.base + c.perKg * (slabs - 1) * 0.5) * mult + (r.cod ? 30 : 0)),
        etaDays: days,
        etaText: eta(days),
      };
    });
  },
};

/** Stand-in for a hyperlocal partner (Borzo / Shadowfax / Porter). Same city only. */
export const mockHyperlocal: ShippingProvider = {
  id: "hyperlocal",
  name: "Borzo",
  mode: "local",
  async quote(r: QuoteRequest): Promise<ShippingOption[]> {
    if (!sameCity(r.pickupPincode, r.dropPincode)) return [];
    // fake distance from the last three digits
    const km = 2 + (Math.abs(parseInt(r.pickupPincode.slice(3), 10) - parseInt(r.dropPincode.slice(3), 10)) % 18);
    const bike = Math.round(35 + km * 6);
    return [
      { id: "hyperlocal:bike", provider: "Borzo", carrier: "Bike rider", price: bike, etaDays: 0, etaText: "Today, 7–9 pm", note: `About ${km} km` },
      { id: "hyperlocal:express", provider: "Borzo", carrier: "Express rider", price: bike + 40, etaDays: 0, etaText: "Within 2 hours of pickup", note: "Insulated bag" },
    ];
  },
};
