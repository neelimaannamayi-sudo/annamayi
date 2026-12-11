import type { DeliveryMode } from "../delivery.ts";

export type QuoteRequest = {
  pickupPincode: string;
  dropPincode: string;
  weightKg: number;
  declaredValue: number;
  cod: boolean;
};

export type ShippingOption = {
  id: string;            // stable id the checkout sends back, e.g. "dtdc"
  provider: string;      // "DTDC", "Borzo"…
  carrier: string;       // "DTDC Priority", "Same-day rider"…
  price: number;         // what the platform pays, in ₹
  etaDays: number;       // 0 = today
  etaText: string;
  note?: string;
};

export interface ShippingProvider {
  id: string;
  name: string;
  mode: DeliveryMode;
  /** Returns available options, or [] if the route isn't serviceable. */
  quote(req: QuoteRequest): Promise<ShippingOption[]>;
}
