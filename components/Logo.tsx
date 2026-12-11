import Link from "next/link";

/** The round badge: a heart full of dry fruits on a brown, gold-rimmed seal (same artwork as the browser icon). */
export function LogoMark({ className = "h-11 w-11" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-mark.svg" alt="" aria-hidden width={44} height={44} className={`shrink-0 ${className}`} />;
}

export default function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Annamayi home">
      <LogoMark className="h-11 w-11 transition-transform group-hover:rotate-[-6deg]" />
      <span className="flex flex-col">
        <span className={`font-[Georgia,'Times_New_Roman',serif] text-[1.65rem] leading-none font-bold tracking-tight ${light ? "text-paper" : "text-[#5a2410]"}`}>
          Annamayi
        </span>
        <span className={`mt-0.5 font-[Georgia,'Times_New_Roman',serif] text-[11px] leading-none italic ${light ? "text-[#f6cd6a]" : "text-[#a8681a]"}`}>
          Taste the Goodness
        </span>
      </span>
    </Link>
  );
}
