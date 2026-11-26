import { sameCity } from "../delivery.ts";
import type { QuoteRequest, ShippingOption, ShippingProvider } from "./types.ts";

/**
 * Borzo (formerly WeFast) hyperlocal adapter, https://borzodelivery.com/in/business-api/doc
 * Uses the "calculate-order" endpoint to price a same-day rider.
 * Swap this file for Shadowfax / Porter / ONDC logistics if you pick a different partner:
 * only the ShippingProvider interface matters to the rest of the app.
 *
 * Not yet tested against a live account: check field names on first run.
 */
export function borzoProvider(apiToken: string, opts: { sandbox?: boolean } = {}): ShippingProvider {
  const base = opts.sandbox ? "https://robotapitest-in.borzodelivery.com/api/business/1.6" : "https://robot-in.borzodelivery.com/api/business/1.6";
  return {
    id: "hyperlocal",
    name: "Borzo",
    mode: "local",
    async quote(r: QuoteRequest): Promise<ShippingOption[]> {
      if (!sameCity(r.pickupPincode, r.dropPincode)) return [];
      const res = await fetch(`${base}/calculate-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-DV-Auth-Token": apiToken },
        body: JSON.stringify({
          matter: "Home-cooked food",
          total_weight_kg: Math.ceil(r.weightKg),
          insurance_amount: String(r.declaredValue),
          // Borzo needs street addresses; pincodes alone price roughly. Pass full addresses once checkout collects them.
          points: [{ address: r.pickupPincode }, { address: r.dropPincode }],
        }),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Borzo quote failed (${res.status})`);
      const body = (await res.json()) as { is_successful?: boolean; order?: { payment_amount?: string } };
      if (!body.is_successful || !body.order?.payment_amount) return [];
      return [{ id: "hyperlocal:borzo", provider: "Borzo", carrier: "Same-day rider", price: Math.round(Number(body.order.payment_amount)), etaDays: 0, etaText: "Today" }];
    },
  };
}
