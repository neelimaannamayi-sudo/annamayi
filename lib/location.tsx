"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/** Where the shopper wants things delivered. Saved in the browser. */
export type DeliveryLocation = {
  pincode: string;
  city: string;
  state?: string;
  /** House / building / street, when we know it (from the map or typed in). */
  line1?: string;
  /** Area or locality. */
  area?: string;
  /** Full formatted address from Google, for display. */
  formatted?: string;
  lat?: number;
  lng?: number;
};

type Ctx = {
  location: DeliveryLocation | null;
  setLocation: (l: DeliveryLocation) => void;
  ready: boolean;
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
};

const LocationContext = createContext<Ctx | null>(null);
const KEY = "annamayi.location.v1";

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLoc] = useState<DeliveryLocation | null>(null);
  const [ready, setReady] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (raw && /^\d{6}$/.test(raw.pincode)) setLoc(raw);
    } catch {}
    setReady(true);
  }, []);

  const setLocation = useCallback((l: DeliveryLocation) => {
    setLoc(l);
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
  }, []);

  return (
    <LocationContext.Provider value={{ location, setLocation, ready, pickerOpen, openPicker: () => setPickerOpen(true), closePicker: () => setPickerOpen(false) }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const c = useContext(LocationContext);
  if (!c) throw new Error("useLocation must be used inside LocationProvider");
  return c;
}

/** Short text for the header, e.g. "Banjara Hills 500034". */
export function locationLabel(l: DeliveryLocation) {
  return `${l.area || l.city || "Pincode"} ${l.pincode}`.trim();
}

/** Turn Google address components into our fields. */
export function fromGoogleComponents(
  comps: { types: string[]; longText?: string | null; long_name?: string }[],
  extra: Partial<DeliveryLocation> = {},
): DeliveryLocation {
  const get = (...types: string[]) => {
    for (const t of types) {
      const c = comps.find((x) => x.types.includes(t));
      const v = c?.longText ?? c?.long_name;
      if (v) return v;
    }
    return "";
  };
  const line1 = [get("premise", "subpremise"), get("street_number"), get("route")].filter(Boolean).join(", ");
  return {
    pincode: get("postal_code"),
    city: get("locality", "administrative_area_level_3", "administrative_area_level_2"),
    state: get("administrative_area_level_1"),
    area: get("sublocality_level_1", "sublocality", "neighborhood", "sublocality_level_2"),
    line1: line1 || undefined,
    ...extra,
  };
}
