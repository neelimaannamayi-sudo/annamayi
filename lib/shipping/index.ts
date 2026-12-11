import type { DeliveryMode } from "../delivery.ts";
import type { ShippingProvider } from "./types.ts";
import { mockHyperlocal, mockShiprocket } from "./mock.ts";
import { shiprocketProvider } from "./shiprocket.ts";
import { borzoProvider } from "./borzo.ts";
import { dtdcTracker } from "./dtdc.ts";
import type { TrackingProvider } from "./tracking.ts";

/** Picks real providers when credentials are present in .env.local, otherwise the mocks. */
export function providerFor(mode: DeliveryMode): ShippingProvider {
  if (mode === "courier") {
    const { SHIPROCKET_EMAIL: e, SHIPROCKET_PASSWORD: p } = process.env;
    return e && p ? shiprocketProvider(e, p) : mockShiprocket;
  }
  const t = process.env.BORZO_API_TOKEN;
  return t ? borzoProvider(t, { sandbox: process.env.BORZO_SANDBOX === "1" }) : mockHyperlocal;
}

export const usingMocks = () => ({
  courier: !(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD),
  local: !process.env.BORZO_API_TOKEN,
});

/** DTDC live tracking, or null when no credentials are set (the dashboard then links to DTDC's public tracking page). */
export function dtdcTrackerOrNull(): TrackingProvider | null {
  const { DTDC_TRACKING_TOKEN: token, DTDC_USERNAME: username, DTDC_PASSWORD: password } = process.env;
  if (token) return dtdcTracker({ token });
  if (username && password) return dtdcTracker({ username, password });
  return null;
}
