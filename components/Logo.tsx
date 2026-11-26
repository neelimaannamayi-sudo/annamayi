import Link from "next/link";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#b3321e" />
      <path d="M9 21 h22 q-1.5 9.5 -11 10 q-9.5 -.5 -11 -10 z" fill="#fbf3e6" />
      <path d="M7.5 21 h25" stroke="#fbf3e6" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 17 q-2.5 -3 0 -6 M20.5 17 q-2.5 -3.5 0 -7.5 M25 17 q-2.5 -3 0 -6" stroke="#e2a128" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Annamayi home">
      <LogoMark />
      <span className={`font-display text-[1.6rem] leading-none font-semibold tracking-tight ${tone === "light" ? "text-paper" : "text-ink"}`}>
        Annamayi
      </span>
    </Link>
  );
}
