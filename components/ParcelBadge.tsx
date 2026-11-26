import { Bike, Truck } from "lucide-react";
import type { DeliveryMode } from "@/lib/delivery.ts";

export default function ParcelBadge({ mode, city }: { mode: DeliveryMode; city?: string }) {
  return mode === "local" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-turmeric-soft px-2.5 py-0.5 text-xs font-semibold text-[#7a4f06]">
      <Bike className="h-3.5 w-3.5" /> Fresh · same-day{city ? ` in ${city}` : ""}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft px-2.5 py-0.5 text-xs font-semibold text-leaf">
      <Truck className="h-3.5 w-3.5" /> Packaged · courier
    </span>
  );
}
