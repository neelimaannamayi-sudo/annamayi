import type { DeliveryMode } from "../delivery.ts";
import type { ShippingProvider } from "./types.ts";
import { mockHyperlocal } from "./mock.ts";
import { dtdcProvider } from "./dtdc.ts";
import { borzoProvider } from "./borzo.ts";
import { usingDefaultRates } from "./rates.ts";

/**
 * Packaged food (pickles, cookies…) ships with DTDC anywhere in India.
 * Fresh, short-life food goes by a same-day rider within the kitchen's city (Borzo, or an estimate without a token).
 */
export function providerFor(mode: DeliveryMode): ShippingProvider {
  if (mode === "courier") return dtdcProvider;
  const t = process.env.BORZO_API_TOKEN;
  return t ? borzoProvider(t, { sandbox: process.env.BORZO_SANDBOX === "1" }) : mockHyperlocal;
}

/** Which prices are still placeholders: DTDC without your contract rate card, local delivery without Borzo. */
export const usingMocks = () => ({
  courier: usingDefaultRates(),
  local: !process.env.BORZO_API_TOKEN,
});
