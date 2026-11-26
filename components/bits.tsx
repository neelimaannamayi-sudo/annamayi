import { Star } from "lucide-react";
import type { Diet } from "@/lib/data.ts";

export function DietMark({ diet, className = "" }: { diet: Diet; className?: string }) {
  const color = diet === "veg" ? "#3d6a3a" : diet === "egg" ? "#c27c0e" : "#9b2a16";
  const label = diet === "veg" ? "Vegetarian" : diet === "egg" ? "Contains egg" : "Non-vegetarian";
  return (
    <span title={label} aria-label={label} className={`inline-grid h-[14px] w-[14px] shrink-0 place-items-center rounded-[3px] border-[1.5px] bg-white ${className}`} style={{ borderColor: color }}>
      {diet === "veg" ? (
        <span className="h-[6px] w-[6px] rounded-full" style={{ background: color }} />
      ) : (
        <span className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent" style={{ borderBottomColor: color }} />
      )}
    </span>
  );
}

export function Stars({ rating, reviews, size = "sm" }: { rating: number; reviews?: number; size?: "sm" | "md" }) {
  if (reviews === 0 || !rating)
    return <span className={`inline-flex items-center rounded-md bg-turmeric-soft px-1.5 font-semibold text-[#7a4f06] ${size === "md" ? "py-0.5 text-sm" : "py-px text-[11px]"}`}>New</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-1 rounded-md bg-leaf px-1.5 font-semibold text-white ${size === "md" ? "py-0.5 text-sm" : "py-px text-[11px]"}`}>
        {rating.toFixed(1)} <Star className={size === "md" ? "h-3.5 w-3.5" : "h-2.5 w-2.5"} fill="currentColor" strokeWidth={0} />
      </span>
      {reviews !== undefined && <span className={`text-muted ${size === "md" ? "text-sm" : "text-xs"}`}>({reviews.toLocaleString("en-IN")})</span>}
    </span>
  );
}

const spiceWords = ["Mild", "Gentle heat", "Medium hot", "Fiery"];

export function SpiceMeter({ level, showLabel = false }: { level: number; showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`Spice: ${spiceWords[level]}`}>
      <span className="inline-flex gap-[3px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 12 16" className={`h-3.5 w-2.5 ${i <= level ? "text-chilli" : "text-clay"}`}>
            <path d="M6.5 1.5 q1.5 0 1.2 2 q3.3 1.5 2.3 6 q-1.2 5 -6.5 5.5 q3.2 -3 2.4 -8 q-.2 -2 .6 -3.5 q-.8 -.4 0 -2z" fill="currentColor" />
          </svg>
        ))}
      </span>
      {showLabel && <span className="text-sm text-ink-soft">{spiceWords[level]}</span>}
      <span className="sr-only">Spice level: {spiceWords[level]}</span>
    </span>
  );
}

export function ChefAvatar({ initials, size = 40, tone = "#b3321e" }: { initials: string; size?: number; tone?: string }) {
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full font-display font-semibold text-paper ring-2 ring-paper" style={{ width: size, height: size, background: tone, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-[1.7rem] leading-[1.1] font-medium md:text-[2.15rem]">{title}</h2>
      </div>
      {action}
    </div>
  );
}
