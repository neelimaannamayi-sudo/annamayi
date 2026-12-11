import { sameCity } from "../delivery.ts";
import type { QuoteRequest, ShippingOption, ShippingProvider } from "./types.ts";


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
