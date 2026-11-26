import { NextResponse } from "next/server";
import { one } from "@/lib/db.ts";
import { isPincode, type DeliveryMode } from "@/lib/delivery.ts";
import { providerFor, usingMocks } from "@/lib/shipping/index.ts";
import type { ShippingOption } from "@/lib/shipping/types.ts";

type Body = { pincode: string; cod?: boolean; parcels: { key: string; chef: string; mode: DeliveryMode; weightKg: number; value: number }[] };

export type QuoteResponse = {
  mock: { courier: boolean; local: boolean };
  parcels: { key: string; options: ShippingOption[]; error?: string }[];
};

export async function POST(req: Request) {
  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!isPincode(body.pincode ?? "")) return NextResponse.json({ error: "Enter a valid 6-digit pincode." }, { status: 400 });
  if (!Array.isArray(body.parcels) || body.parcels.length > 20) return NextResponse.json({ error: "Bad parcels" }, { status: 400 });

  const parcels = await Promise.all(
    body.parcels.map(async (p) => {
      const chef = await one<{ pincode: string; kitchen: string; city: string }>("SELECT pincode, kitchen_name AS kitchen, city FROM brands WHERE slug = ? AND status = 'approved'", [String(p.chef)]);
      if (!chef || (p.mode !== "courier" && p.mode !== "local")) return { key: p.key, options: [], error: "Unknown kitchen." };
      try {
        const options = await providerFor(p.mode).quote({
          pickupPincode: chef.pincode,
          dropPincode: body.pincode,
          weightKg: Math.max(0.1, Number(p.weightKg) || 0.5),
          declaredValue: Math.max(0, Number(p.value) || 0),
          cod: !!body.cod,
        });
        options.sort((a, b) => a.price - b.price || a.etaDays - b.etaDays);
        if (!options.length)
          return {
            key: p.key, options,
            error: p.mode === "local"
              ? `Fresh food from ${chef.kitchen} is delivered within ${chef.city} only.`
              : "No courier delivers to this pincode yet.",
          };
        return { key: p.key, options };
      } catch (e) {
        console.error("shipping quote failed", e);
        return { key: p.key, options: [], error: "Couldn't fetch delivery prices right now. Please try again." };
      }
    }),
  );

  return NextResponse.json({ mock: usingMocks(), parcels } satisfies QuoteResponse);
}
