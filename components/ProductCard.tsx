import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { discountPct, type Product } from "@/lib/data.ts";
import { dispatchText } from "@/lib/format.ts";
import ProductThumb from "./ProductThumb.tsx";
import { DietMark, Stars } from "./bits.tsx";
import CardBuy from "./CardBuy.tsx";

export default function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const chef = p.brand!;
  const off = Math.max(...p.variants.map(discountPct));
  const many = p.variants.length > 1;
  return (
    <article className="group relative flex flex-col" data-priority={priority || undefined}>
      <Link href={`/p/${p.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-cream">
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.035]">
          <ProductThumb p={p} />
        </div>
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {off > 0 && <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-chilli shadow-sm">{many ? "Up to " : ""}{off}% off</span>}
          {p.tags.includes("seasonal") && <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-medium text-paper backdrop-blur">Seasonal</span>}
        </div>
      </Link>
      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <DietMark diet={p.diet} />
          <span className="truncate">{p.region}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0">{chef.city}</span>
        </div>
        <h3 className="mt-1 font-sans text-[15px] leading-snug font-semibold tracking-normal">
          <Link href={`/p/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">{p.name}</Link>
        </h3>
        <Link href={`/chef/${chef.slug}`} className="relative z-10 mt-0.5 inline-flex w-fit max-w-full items-center gap-1 text-[13px] text-ink-soft hover:text-chilli">
          <span className="text-muted">by</span> <span className="truncate font-display font-medium italic">{chef.kitchen}</span>
          {chef.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-leaf" aria-label="Verified kitchen" />}
        </Link>
        <div className="mt-1.5"><Stars rating={p.rating} reviews={p.reviews} /></div>
        <CardBuy variants={p.variants} dispatch={dispatchText(p.dispatchDays)} />
      </div>
    </article>
  );
}
