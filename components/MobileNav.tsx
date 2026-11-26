"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/lib/cart.tsx";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/categories", label: "Browse", Icon: LayoutGrid },
  { href: "/search", label: "Search", Icon: Search },
  { href: "/cart", label: "Cart", Icon: ShoppingBag },
  { href: "/account", label: "Account", Icon: User },
];

export default function MobileNav() {
  const path = usePathname();
  const { totals, ready } = useCart();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-clay bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? "text-chilli" : "text-ink-soft"}`}>
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                {label}
                {href === "/cart" && ready && totals.items > 0 && (
                  <span className="absolute top-1.5 left-1/2 ml-2 grid h-4 min-w-4 place-items-center rounded-full bg-chilli px-1 text-[10px] font-bold text-white">{totals.items}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
