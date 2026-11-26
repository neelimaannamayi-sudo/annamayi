import type { QuoteRequest, ShippingOption, ShippingProvider } from "./types.ts";

/**
 * Shiprocket adapter (https://apidocs.shiprocket.in).
 * Needs an API user: Shiprocket dashboard > Settings > API > Create API user.
 * Amazon Shipping, Delhivery, Blue Dart, Xpressbees etc. come back as courier companies.
 *
 * Not yet tested against a live account: check field names on first run.
 */
const BASE = "https://apiv2.shiprocket.in/v1/external";

let cached: { token: string; until: number } | null = null;

async function token(email: string, password: string): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Shiprocket login failed (${res.status})`);
  const data = (await res.json()) as { token: string };
  cached = { token: data.token, until: Date.now() + 9 * 24 * 3600 * 1000 }; // tokens last 10 days
  return data.token;
}

type Courier = { courier_company_id: number; courier_name: string; rate: number; estimated_delivery_days?: string | number; etd?: string };

export function shiprocketProvider(email: string, password: string): ShippingProvider {
  return {
    id: "shiprocket",
    name: "Shiprocket",
    mode: "courier",
    async quote(r: QuoteRequest): Promise<ShippingOption[]> {
      const qs = new URLSearchParams({
        pickup_postcode: r.pickupPincode,
        delivery_postcode: r.dropPincode,
        weight: String(r.weightKg),
        cod: r.cod ? "1" : "0",
        declared_value: String(r.declaredValue),
      });
      const res = await fetch(`${BASE}/courier/serviceability/?${qs}`, {
        headers: { Authorization: `Bearer ${await token(email, password)}` },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Shiprocket serviceability failed (${res.status})`);
      const body = (await res.json()) as { data?: { available_courier_companies?: Courier[] } };
      return (body.data?.available_courier_companies ?? []).map((c) => {
        const days = Number(c.estimated_delivery_days) || 4;
        return {
          id: `shiprocket:${c.courier_company_id}`,
          provider: "Shiprocket",
          carrier: c.courier_name,
          price: Math.round(c.rate),
          etaDays: days,
          etaText: c.etd || `${days} days`,
        };
      });
    },
  };
}
