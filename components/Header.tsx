"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Heart, MapPin, Search, ShoppingBag, User } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { categories } from "@/lib/data.ts";
import { useCart } from "@/lib/cart.tsx";
import { locationLabel, useLocation } from "@/lib/location.tsx";
import Logo from "./Logo.tsx";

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
        placeholder="Search avakaya, chakli, Kolkata sweets…"
        aria-label="Search home-made food"
        className="h-12 w-full rounded-full border border-clay bg-white pr-28 pl-11 text-[15px] placeholder:text-muted/80 focus:border-chilli focus:outline-none"
      />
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
          <p><span className="text-turmeric">●</span>&nbsp; Cooked in real homes, by verified home chefs</p>
          <p className="hidden md:block">Kitchen offers on free delivery &amp; discounts · Same-day fresh meals in-city &nbsp;·&nbsp; <Link href="/brand/register" className="underline decoration-turmeric underline-offset-4 hover:text-turmeric">Sell your cooking</Link></p>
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
            <Link key={c.slug} href={`/c/${c.slug}`} className={`shrink-0 border-b-2 pt-1 pb-3 font-medium transition-colors ${active ? "border-chilli text-chilli" : "border-transparent text-ink-soft hover:text-ink"}`}>
              {c.name}
            </Link>
          );
        })}
        <Link href="/search?sort=newest" className="shrink-0 border-b-2 border-transparent pt-1 pb-3 font-medium text-ink-soft hover:text-ink">New this week</Link>
        <Link href="/reviews" className={`shrink-0 border-b-2 pt-1 pb-3 font-medium transition-colors ${path === "/reviews" ? "border-chilli text-chilli" : "border-transparent text-ink-soft hover:text-ink"}`}>Reviews</Link>
      </nav>
    </header>
  );
}
