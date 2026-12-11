"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Heart, MapPin, Mic, Search, ShoppingBag, User, X } from "lucide-react";
import { useVoiceUI, voiceControls } from "@/lib/voice-store.ts";
import { Suspense, useEffect, useState } from "react";
import { categories } from "@/lib/data.ts";
import { useCart } from "@/lib/cart.tsx";
import { locationLabel, useLocation } from "@/lib/location.tsx";
import Logo from "./Logo.tsx";

/** Starts a spoken conversation with the shopping assistant (components/VoiceAssistant.tsx). Hidden where the browser can't listen. */
function VoiceMic() {
  const [ok, setOk] = useState(false);
  useEffect(() => { setOk(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined"); }, []);
  if (!ok) return null;
  return (
    <button type="button" onClick={() => voiceControls.toggle()}
      aria-label="Talk to the Annamayi assistant" title="Talk to our assistant"
      className="absolute top-1.5 right-[5.5rem] grid h-9 w-9 place-items-center rounded-full text-chilli hover:bg-turmeric-soft">
      <Mic className="h-5 w-5" />
    </button>
  );
}

const BAR_SHAPE = [0.45, 0.75, 1, 0.75, 0.45];
const LANG_LABEL: Record<string, string> = {
  "en-IN": "English", "hi-IN": "हिन्दी", "te-IN": "తెలుగు", "ta-IN": "தமிழ்", "kn-IN": "ಕನ್ನಡ", "ml-IN": "മലയാളം",
  "mr-IN": "मराठी", "bn-IN": "বাংলা", "gu-IN": "ગુજરાતી", "pa-IN": "ਪੰਜਾਬੀ", "od-IN": "ଓଡ଼ିଆ",
};

/** Compact voice capsule that sits over the search bar while the shopper talks to the assistant. */
function VoicePill() {
  const { voice, note, lang, level } = useVoiceUI();
  if (voice === "off" && !note) return null;
  const glow = voice === "speaking" ? "from-leaf via-turmeric to-leaf" : voice === "thinking" ? "from-ink-soft via-turmeric/60 to-ink-soft" : "from-chilli via-turmeric to-chilli";
  const label = note || (voice === "listening" ? "Listening…" : voice === "thinking" ? "Thinking…" : "Speaking…");
  return (
    <div role="group" aria-label="Voice assistant"
      className="absolute inset-0 z-20 flex items-center gap-1.5 overflow-hidden rounded-full bg-ink pr-1.5 pl-2 shadow-[0_0_28px_rgba(226,161,40,0.45)] ring-1 ring-turmeric/40">
      {/* soft moving glow behind the controls */}
      <span aria-hidden className={`pointer-events-none absolute top-1/2 left-6 h-20 w-3/5 -translate-y-1/2 rounded-full bg-gradient-to-r opacity-60 blur-2xl transition-colors duration-500 ${glow} ${voice === "listening" ? "" : "animate-pulse"}`}
        style={voice === "listening" ? { opacity: 0.35 + level * 0.55 } : undefined} />
      <button type="button" onClick={() => voiceControls.tap()} disabled={voice === "off"}
        aria-label={voice === "listening" ? "Done speaking, answer now" : "Stop and speak again"}
        className="relative flex h-9 shrink-0 items-center gap-[3px] px-2">
        {BAR_SHAPE.map((s, i) => (
          <span key={i} className="w-[3px] origin-center rounded-full bg-paper transition-[height] duration-100"
            style={
              voice === "speaking" ? { height: 22 * s, animation: `voicebar 0.9s ease-in-out ${i * 0.12}s infinite` }
              : voice === "listening" ? { height: Math.max(4, 4 + 20 * s * level) }
              : { height: 5, opacity: 0.6 }
            } />
        ))}
      </button>
      <span aria-live="polite" className={`relative min-w-0 flex-1 truncate text-[13px] ${note ? "text-turmeric-soft" : "text-paper/85"}`}>
        {label}{!note && lang && voice !== "off" ? <span className="text-paper/50"> · {LANG_LABEL[lang] ?? lang}</span> : null}
      </span>
      {voice !== "off" && (
        <button type="button" onClick={() => voiceControls.tap()} title={voice === "listening" ? "Done, answer now" : "Interrupt"}
          aria-label={voice === "listening" ? "Done speaking, answer now" : "Interrupt and speak"}
          className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-paper ring-1 ring-white/25 transition ${voice === "listening" ? "bg-chilli" : "bg-white/15 hover:bg-white/25"}`}>
          <Mic className="h-4 w-4" />
        </button>
      )}
      <button type="button" onClick={() => voiceControls.end()} aria-label="End voice conversation" title="End"
        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-paper ring-1 ring-white/25 hover:bg-white/25">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => setQ(params.get("q") ?? ""), [params]);
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); router.push(`/search${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}
      className={`relative ${className}`}
    >
      <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        placeholder="Search gongura, tomato pickle, cookies…"
        aria-label="Search home-made food"
        className="h-12 w-full rounded-full border border-clay bg-white pr-36 pl-11 text-[15px] placeholder:text-muted/80 focus:border-chilli focus:outline-none"
      />
      <VoiceMic />
      <VoicePill />
      <button className="absolute top-1.5 right-1.5 h-9 rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-chilli">Search</button>
    </form>
  );
}

type HeaderUser = { name: string; role: "customer" | "brand" | "admin" } | null;

export default function Header({ user }: { user: HeaderUser }) {
  const { totals, ready } = useCart();
  const path = usePathname();
  const count = ready ? totals.items : 0;
  const { location, ready: locReady, openPicker } = useLocation();
  const where = !locReady ? "" : location ? locationLabel(location) : "Select location";

  return (
    <header className="sticky top-0 z-40 border-b border-clay/70 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="bg-ink text-paper/90">
        <div className="container-page flex h-9 items-center justify-between text-[12.5px]">
          <p><span className="text-turmeric">●</span>&nbsp; Now open: Andhra pickles &amp; home-baked cookies</p>
          <p className="hidden md:block">Ships across India &nbsp;·&nbsp; Kitchen registrations open &nbsp;·&nbsp; <Link href="/brand/register" className="underline decoration-turmeric underline-offset-4 hover:text-turmeric">Sell your cooking</Link></p>
        </div>
      </div>

      <div className="container-page flex h-[72px] items-center gap-4 md:gap-8">
        <Logo />
        <button type="button" onClick={openPicker} className="hidden max-w-56 items-center gap-2 rounded-lg px-2 py-1 text-left leading-tight hover:bg-cream lg:flex" aria-label={`Deliver to ${where}. Change location`}>
          <MapPin className="h-5 w-5 shrink-0 text-chilli" />
          <span className="min-w-0">
            <span className="block text-[11px] text-muted">Deliver to</span>
            <span className="flex items-center gap-0.5 text-sm font-semibold"><span className="truncate">{where || "\u00a0"}</span><ChevronDown className="h-3.5 w-3.5 shrink-0" /></span>
          </span>
        </button>
        <Suspense fallback={<div className="hidden flex-1 md:block" />}>
          <SearchBox className="hidden flex-1 md:block" />
        </Suspense>
        <nav className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href={user ? { customer: "/account", brand: "/brand", admin: "/admin" }[user.role] : "/login"} className="hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-medium hover:bg-cream sm:flex">
            <User className="h-5 w-5" />
            <span className="hidden max-w-32 truncate xl:inline">{user ? (user.role === "customer" ? user.name.split(" ")[0] : user.role === "brand" ? "My kitchen" : "Admin") : "Sign in"}</span>
          </Link>
          <Link href="/account" aria-label="Wishlist" className="hidden h-11 w-11 place-items-center rounded-full hover:bg-cream sm:grid"><Heart className="h-5 w-5" /></Link>
          <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative flex h-11 items-center gap-2 rounded-full bg-chilli pr-4 pl-3.5 text-sm font-semibold text-white hover:bg-chilli-deep">
            <ShoppingBag className="h-5 w-5" />
            <span className="tabular-nums">{count}</span>
          </Link>
        </nav>
      </div>

      <div className="container-page pb-3 md:hidden">
        <Suspense fallback={null}><SearchBox /></Suspense>
      </div>
      <div className="container-page -mt-1 pb-2 lg:hidden">
        <button type="button" onClick={openPicker} className="flex max-w-full items-center gap-1.5 text-[13px]">
          <MapPin className="h-4 w-4 shrink-0 text-chilli" />
          <span className="text-muted">Deliver to</span>
          <span className="truncate font-semibold">{where}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      <nav aria-label="Categories" className="container-page -mb-px flex gap-6 overflow-x-auto text-[14px] [scrollbar-width:none]">
        {categories.map((c) => {
          const active = path === `/c/${c.slug}`;
          return (
            <Link key={c.slug} href={`/c/${c.slug}`} className={`flex shrink-0 items-center gap-1.5 border-b-2 pt-1 pb-3 font-medium transition-colors ${active ? "border-chilli text-chilli" : c.live ? "border-transparent text-ink-soft hover:text-ink" : "border-transparent text-muted/80 hover:text-ink-soft"}`}>
              {c.name}
              {!c.live && <span className="rounded-full bg-cream px-1.5 py-px text-[10px] font-semibold tracking-wide text-muted uppercase">Soon</span>}
            </Link>
          );
        })}
        <Link href="/reviews" className={`shrink-0 border-b-2 pt-1 pb-3 font-medium transition-colors ${path === "/reviews" ? "border-chilli text-chilli" : "border-transparent text-ink-soft hover:text-ink"}`}>Reviews</Link>
      </nav>
    </header>
  );
}
