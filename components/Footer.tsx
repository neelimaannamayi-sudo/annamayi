import Link from "next/link";
import { categories } from "@/lib/data.ts";
import Logo from "./Logo.tsx";

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink pb-24 text-paper/80 md:pb-0">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo tone="light" />
          <p className="mt-5 text-[15px] leading-relaxed text-paper/70">
            Annamayi means &ldquo;made of food&rdquo;. We connect families who cook beautifully with people who miss eating that way. Every kitchen is visited, every recipe is someone&rsquo;s own.
          </p>
        </div>
        <FooterCol title="Shop" links={categories.slice(0, 6).map((c) => [c.name, `/c/${c.slug}`])} />
        <FooterCol title="Home chefs" links={[["Start selling", "/brand/register"], ["Food safety standards", "/become-a-chef#safety"], ["Kitchen sign-in", "/brand/login"], ["Payout policy", "/become-a-chef"]]} />
        <FooterCol title="Help" links={[["Customer reviews", "/reviews"], ["Track an order", "/account"], ["Returns & damaged items", "/account"], ["Contact us", "/account"], ["About Annamayi", "/"]]} />
      </div>
      <div className="border-t border-paper/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-paper/50 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Annamayi. Made with care in India.</p>
          <p>Prices include GST where applicable. FSSAI details are shown on every product.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: string[][] }) {
  return (
    <div>
      <h4 className="mb-4 text-xs font-semibold tracking-[0.14em] text-turmeric uppercase">{title}</h4>
      <ul className="space-y-2.5 text-[15px]">
        {links.map(([label, href]) => (
          <li key={label}><Link href={href} className="hover:text-paper">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
