"use client";

/* Delivery-location picker: Google Map with a centre pin, place search and
   "use my current location". Falls back to a plain pincode form when no
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set or Maps fails to load. */

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, X } from "lucide-react";
import { fromGoogleComponents, useLocation, type DeliveryLocation } from "@/lib/location.tsx";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const DEFAULT_CENTER = { lat: 17.385, lng: 78.4867 }; // Hyderabad

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global { interface Window { google?: any; __amMapsReady?: () => void; gm_authFailure?: () => void } }

let mapsPromise: Promise<any> | null = null;
function loadMaps(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google);
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise((resolve, reject) => {
    window.__amMapsReady = () => resolve(window.google);
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&region=IN&language=en&callback=__amMapsReady`;
    s.async = true;
    s.onerror = () => { mapsPromise = null; reject(new Error("Google Maps failed to load")); };
    document.head.appendChild(s);
  });
  return mapsPromise;
}

type Props = {
  /** Called with the confirmed location (also saved as the shopper's delivery location). */
  onConfirm?: (l: DeliveryLocation) => void;
};

export default function LocationPicker({ onConfirm }: Props) {
  const { location, setLocation, pickerOpen, closePicker } = useLocation();
  if (!pickerOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="loc-title" onMouseDown={(e) => { if (e.target === e.currentTarget) closePicker(); }}>
      <div className="flex max-h-[95vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-clay px-5 py-4">
          <h2 id="loc-title" className="text-lg font-semibold">Choose delivery location</h2>
          <button type="button" onClick={closePicker} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream"><X className="h-5 w-5" /></button>
        </div>
        <PickerBody
          initial={location}
          onDone={(l) => { setLocation(l); onConfirm?.(l); closePicker(); }}
          onCancel={closePicker}
        />
      </div>
    </div>
  );
}

function PickerBody({ initial, onDone, onCancel }: { initial: DeliveryLocation | null; onDone: (l: DeliveryLocation) => void; onCancel: () => void }) {
  const [mapsState, setMapsState] = useState<"off" | "loading" | "ready" | "failed">(KEY ? "loading" : "off");
  const [draft, setDraft] = useState<DeliveryLocation>(initial ?? { pincode: "", city: "" });
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const mapEl = useRef<HTMLDivElement>(null);
  const searchEl = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const geocoder = useRef<any>(null);
  const skipNextIdle = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  // Load Maps, build the map, the search box and the geocoder.
  useEffect(() => {
    if (!KEY) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Google calls this when the key is wrong, restricted or billing is off.
    window.gm_authFailure = () => { if (!cancelled) setMapsState("failed"); };
    (async () => {
      try {
        const g = await loadMaps();
        const [{ Map }, { Geocoder }, places] = await Promise.all([
          g.maps.importLibrary("maps"),
          g.maps.importLibrary("geocoding"),
          g.maps.importLibrary("places"),
        ]);
        if (cancelled || !mapEl.current) return;
        const center = initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : DEFAULT_CENTER;
        map.current = new Map(mapEl.current, {
          center, zoom: initial?.lat != null ? 17 : 12,
          disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: "greedy",
        });
        geocoder.current = new Geocoder();

        // Re-read the address under the pin whenever the map stops moving.
        map.current.addListener("idle", () => {
          if (skipNextIdle.current) { skipNextIdle.current = false; return; }
          clearTimeout(timer);
          timer = setTimeout(() => void reverseGeocode(), 250);
        });

        // Place search (Places API "new" web component).
        if (places.PlaceAutocompleteElement && searchEl.current) {
          const ac = new places.PlaceAutocompleteElement({ includedRegionCodes: ["in"] });
          ac.setAttribute("placeholder", "Search area, street or building");
          ac.style.width = "100%";
          ac.style.colorScheme = "light";
          searchEl.current.replaceChildren(ac);
          ac.addEventListener("gmp-select", async (ev: any) => {
            try {
              const place = ev.placePrediction.toPlace();
              await place.fetchFields({ fields: ["location", "formattedAddress", "addressComponents"] });
              const loc = place.location;
              skipNextIdle.current = true;
              map.current.setCenter(loc);
              map.current.setZoom(17);
              const next = fromGoogleComponents(place.addressComponents ?? [], { formatted: place.formattedAddress, lat: loc.lat(), lng: loc.lng() });
              setDraft((d) => ({ ...next, pincode: next.pincode || d.pincode }));
              setMsg(next.pincode ? null : "Move the pin a little or type your pincode below.");
            } catch {
              setMsg("Couldn't open that place. Try moving the pin instead.");
            }
          });
        }
        setMapsState("ready");
        if (initial?.lat == null) void reverseGeocode();
      } catch {
        if (!cancelled) setMapsState("failed");
      }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function reverseGeocode() {
    if (!map.current || !geocoder.current) return;
    const c = map.current.getCenter();
    if (!c) return;
    const lat = c.lat(), lng = c.lng();
    setResolving(true);
    try {
      const { results } = await geocoder.current.geocode({ location: c });
      const best = results?.find((r: any) => r.address_components?.some((a: any) => a.types.includes("postal_code"))) ?? results?.[0];
      if (!best) throw new Error("none");
      const next = fromGoogleComponents(best.address_components, { formatted: best.formatted_address, lat, lng });
      setDraft((d) => ({ ...next, pincode: next.pincode || d.pincode }));
      setMsg(next.pincode ? null : "We couldn't find a pincode here. Type it below.");
    } catch {
      setDraft((d) => ({ ...d, lat, lng }));
      setMsg("Couldn't read the address here. Type your pincode below.");
    } finally {
      setResolving(false);
    }
  }

  function useCurrent() {
    if (!navigator.geolocation) { setMsg("Your browser can't share its location. Search or type your pincode."); return; }
    setLocating(true);
    setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (map.current) { map.current.setCenter(here); map.current.setZoom(17); }
        else setDraft((d) => ({ ...d, ...here }));
      },
      (err) => {
        setLocating(false);
        setMsg(err.code === err.PERMISSION_DENIED ? "Location access is blocked. Allow it in your browser, or search instead." : "Couldn't find your location. Search or type your pincode.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const pinOk = /^\d{6}$/.test(draft.pincode);
  const showMap = mapsState === "loading" || mapsState === "ready";

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => { e.preventDefault(); if (pinOk) onDone({ ...draft, city: draft.city.trim(), area: draft.area?.trim() || undefined }); }}
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {showMap && (
          <>
            <div ref={searchEl} className="min-h-11">
              <div className="h-11 animate-pulse rounded-lg bg-cream" />
            </div>
            <div className="relative h-72 overflow-hidden rounded-xl border border-clay bg-cream sm:h-80">
              <div ref={mapEl} className="absolute inset-0" />
              {mapsState === "loading" && <div className="absolute inset-0 grid place-items-center text-sm text-muted"><Loader2 className="h-5 w-5 animate-spin" /></div>}
              {mapsState === "ready" && (
                <>
                  {/* Fixed centre pin: drag the map underneath it. */}
                  <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full">
                    <MapPin className="h-10 w-10 fill-chilli text-paper drop-shadow-md" strokeWidth={1.5} />
                  </div>
                  <div className="pointer-events-none absolute top-1/2 left-1/2 h-2 w-4 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-ink/25" />
                  <p className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1 text-xs text-paper">Move the map to place the pin on your door</p>
                </>
              )}
              <button type="button" onClick={useCurrent} className="absolute bottom-3 left-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-chilli shadow-md hover:bg-cream">
                {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />} Use my current location
              </button>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />
              <p className={resolving ? "text-muted" : "text-ink-soft"}>{resolving ? "Finding address…" : draft.formatted ?? "Move the map to choose a spot."}</p>
            </div>
          </>
        )}

        {mapsState === "failed" && <p className="rounded-lg bg-turmeric-soft px-3 py-2 text-sm">The map couldn't load. Enter your pincode instead.</p>}

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Pincode</span>
            <input
              value={draft.pincode}
              onChange={(e) => setDraft({ ...draft, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              inputMode="numeric" autoComplete="postal-code" placeholder="500034" required
              className="h-11 w-full rounded-lg border border-clay bg-white px-3 focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">City</span>
            <input
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              autoComplete="address-level2" placeholder="Hyderabad"
              className="h-11 w-full rounded-lg border border-clay bg-white px-3 focus:border-ink focus:outline-none"
            />
          </label>
        </div>
        {!showMap && (
          <>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Area or locality <span className="font-normal text-muted">(optional)</span></span>
              <input
                value={draft.area ?? ""}
                onChange={(e) => setDraft({ ...draft, area: e.target.value })}
                placeholder="Banjara Hills"
                className="h-11 w-full rounded-lg border border-clay bg-white px-3 focus:border-ink focus:outline-none"
              />
            </label>
          </>
        )}
        {msg && <p className="text-sm text-chilli">{msg}</p>}
        {mapsState === "off" && process.env.NODE_ENV === "development" && (
          <p className="text-xs text-muted">Developer note: add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to .env.local to show the map here.</p>
        )}
      </div>

      <div className="flex gap-3 border-t border-clay px-5 py-4">
        <button type="button" onClick={onCancel} className="h-11 rounded-full px-5 font-semibold hover:bg-cream">Cancel</button>
        <button disabled={!pinOk || resolving} className="h-11 flex-1 rounded-full bg-chilli font-semibold text-white hover:bg-chilli-deep disabled:opacity-50">Confirm location</button>
      </div>
    </form>
  );
}
