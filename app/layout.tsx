import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart.tsx";
import Header from "@/components/Header.tsx";
import { LocationProvider } from "@/lib/location.tsx";
import LocationPicker from "@/components/LocationPicker.tsx";
import Footer from "@/components/Footer.tsx";
import MobileNav from "@/components/MobileNav.tsx";
import CartToast from "@/components/CartToast.tsx";
import VoiceAssistant from "@/components/VoiceAssistant.tsx";
import { liveProducts } from "@/lib/catalog.ts";
import { currentUser } from "@/lib/auth/session.ts";

// Segoe UI comes from Windows itself; Roboto is the fallback on Mac, Android and Linux.
const roboto = Roboto({ subsets: ["latin"], variable: "--font-roboto", weight: ["400", "500", "700"], style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Annamayi · Home-made food from India's home kitchens", template: "%s · Annamayi" },
  description: "Pickles, podis, sweets, snacks and fresh meals cooked by verified home chefs across India. Delivered to your door.",
  openGraph: { siteName: "Annamayi", type: "website" },
};

export const viewport: Viewport = { themeColor: "#fbf7f0" };

/** Every page shows live stock, prices and sign-in state, so nothing is pre-rendered at build time (the build also needs no database). */
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // If the database isn't reachable, still render the shell; pages that need data show app/error.tsx.
  const [catalog, user] = await Promise.all([
    liveProducts().catch((e) => { console.error("[db]", e.message); return []; }),
    currentUser().catch(() => null),
  ]);
  return (
    <html lang="en-IN" className={roboto.variable}>
      <body className="min-h-dvh">
        <LocationProvider>
        <CartProvider catalog={catalog}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-paper">Skip to content</a>
          <Header user={user ? { name: user.name, role: user.role } : null} />
          <main id="main">{children}</main>
          <Footer />
          <MobileNav />
          <CartToast />
          <VoiceAssistant />
          <LocationPicker />
        </CartProvider>
        </LocationProvider>
      </body>
    </html>
  );
}
