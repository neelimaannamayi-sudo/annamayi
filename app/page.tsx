import Link from "next/link";
import { ArrowRight, BadgeCheck, Flame, HandHeart, Truck } from "lucide-react";
import { categories, regions, type Product } from "@/lib/data.ts";
import { approvedBrands, liveProducts } from "@/lib/catalog.ts";
import ProductThumb from "@/components/ProductThumb.tsx";
import ProductCard from "@/components/ProductCard.tsx";
import ProductArt, { tones } from "@/components/ProductArt.tsx";
import { ChefAvatar, SectionHeading, Stars } from "@/components/bits.tsx";


export const dynamic = "force-dynamic";

export default async function Home() {
  let products: Product[], chefs: Awaited<ReturnType<typeof approvedBrands>>;
  try {
    [products, chefs] = await Promise.all([liveProducts(), approvedBrands()]);
  } catch (e) {
    // Answer with a normal page (not a 500) so the host's health check passes and the owner can see what's wrong.
    console.error("[home] database not reachable:", (e as Error).message);
    return <DatabaseProblem code={(e as { code?: string }).code ?? (e as Error).message.slice(0, 80)} />;
  }
  if (products.length < 3) return <EmptyShop />;
  const byPopularity = [...products].sort((a, b) => b.reviews - a.reviews);
  const pick = (slug: string, i: number): Product => products.find((p) => p.slug === slug) ?? byPopularity[i];
  const [heroA, heroB, heroC] = [pick("avakaya-mango-pickle", 0), pick("nolen-gur-sandesh", 1), pick("kacchi-gosht-biryani", 2)];
  const winter = products.filter((p) => p.tags.some((t) => ["seasonal", "winter"].includes(t)) || p.category === "festive").slice(0, 8);
  const topRated = [...products].sort((a, b) => b.rating * Math.log1p(b.reviews) - a.rating * Math.log1p(a.reviews)).slice(0, 8);
  const sameDay = products.filter((p) => p.dispatchDays === 0).slice(0, 4);
  const quoteChef = chefs.find((c) => c.slug === heroA.chef);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-12 pt-10 pb-16 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24">
          <div>
            <p className="eyebrow mb-5">Winter batches are in · {products.length} recipes from {chefs.length} home kitchens</p>
            <h1 className="text-[2.75rem] leading-[1.02] font-medium sm:text-6xl lg:text-[4.4rem]">
              Food that tastes like <em className="font-normal text-chilli italic">someone&rsquo;s home.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Avakaya from a Vijayawada verandah, sandesh from a north Kolkata lane, biryani sealed on dum in old Hyderabad. Cooked in small batches by real families, then sent straight to you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/search" className="inline-flex h-12 items-center gap-2 rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep">Start browsing <ArrowRight className="h-4 w-4" /></Link>
              <Link href="#kitchens" className="inline-flex h-12 items-center rounded-full border border-ink/15 px-6 font-semibold hover:border-ink">Meet the cooks</Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-clay border-y border-clay py-5">
              {[["4.8★", "average rating"], ["18,000+", "orders delivered"], ["100%", "kitchens visited"]].map(([n, l]) => (
                <div key={l} className="px-4 first:pl-0">
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-2xl font-medium">{n}</dd>
                  <dd className="text-[13px] text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto grid w-full max-w-[560px] grid-cols-2 gap-4">
            <Link href={`/p/${heroA.slug}`} className="row-span-2 overflow-hidden rounded-[22px] shadow-[0_30px_60px_-30px_rgba(60,20,10,.5)] transition-transform hover:-rotate-1">
              <div className="h-full min-h-[300px] w-full scale-[1.4]"><ProductThumb p={heroA} /></div>
            </Link>
            <Link href={`/p/${heroB.slug}`} className="mt-10 overflow-hidden rounded-[22px] shadow-[0_30px_60px_-30px_rgba(60,20,10,.45)] transition-transform hover:rotate-1">
              <div className="aspect-square"><ProductThumb p={heroB} /></div>
            </Link>
            <Link href={`/p/${heroC.slug}`} className="overflow-hidden rounded-[22px] shadow-[0_30px_60px_-30px_rgba(60,20,10,.45)] transition-transform hover:rotate-1">
              <div className="aspect-square"><ProductThumb p={heroC} /></div>
            </Link>
            {quoteChef && (
            <figure className="absolute -bottom-8 -left-4 max-w-[270px] rotate-[-2deg] rounded-2xl border border-clay bg-paper p-4 shadow-xl sm:-left-10">
              <blockquote className="font-display text-[15px] leading-snug italic">&ldquo;Everything I send out is made the way my mother made it. No shortcuts.&rdquo;</blockquote>
              <figcaption className="mt-3 flex items-center gap-2 text-xs text-muted">
                <ChefAvatar initials={quoteChef.initials} size={28} />
                <span><b className="font-semibold text-ink">{quoteChef.name}</b>, {quoteChef.city}</span>
              </figcaption>
            </figure>
            )}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page">
        <SectionHeading eyebrow="The pantry" title="What are you hungry for?" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((c) => {
            const t = tones[c.tone];
            const sample = products.find((p) => p.category === c.slug);
            return (
              <Link key={c.slug} href={`/c/${c.slug}`} className="group overflow-hidden rounded-2xl border border-clay bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="aspect-[5/4] overflow-hidden" style={{ background: t.bg }}>
                  <div className="h-full w-full scale-[1.35] transition-transform duration-500 group-hover:scale-[1.45]">{sample ? <ProductThumb p={sample} /> : <ProductArt slug={c.slug} name={c.name} category={c.slug} tone={c.tone} />}</div>
                </div>
                <div className="p-3">
                  <h3 className="font-sans text-[15px] font-semibold tracking-normal">{c.name}</h3>
                  <p className="text-xs text-muted">{c.note}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Seasonal */}
      <section className="mt-20 bg-cream py-16 md:mt-24">
        <div className="container-page">
          <SectionHeading eyebrow="Only for a few weeks" title={<>Winter &amp; festive <em className="text-chilli italic">specials</em></>} action={<Link href="/search?tags=seasonal" className="hidden shrink-0 items-center gap-1 text-sm font-semibold hover:text-chilli sm:inline-flex">See all <ArrowRight className="h-4 w-4" /></Link>} />
          <div className="-mx-5 flex snap-x gap-5 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
            {winter.map((p) => <div key={p.slug} className="w-[62vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none"><ProductCard p={p} /></div>)}
          </div>
        </div>
      </section>

      {/* Kitchens */}
      <section id="kitchens" className="container-page mt-20 scroll-mt-40 md:mt-24">
        <SectionHeading eyebrow="The people behind the food" title="Kitchens we love right now" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {chefs.slice(0, 6).map((c, i) => {
            const theirs = products.filter((p) => p.chef === c.slug);
            return (
              <Link key={c.slug} href={`/chef/${c.slug}`} className="group flex flex-col rounded-[20px] border border-clay bg-white p-6 transition hover:border-ink/30 hover:shadow-lg">
                <div className="flex items-center gap-4">
                  <ChefAvatar initials={c.initials} size={56} tone={Object.values(tones)[i % 6].bg} />
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-xl leading-tight font-medium">{c.kitchen}{c.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-leaf" aria-label="Verified kitchen" />}</h3>
                    <p className="text-sm text-muted">{c.name} · {c.city}</p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{c.story}</p>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-clay pt-4 text-sm">
                  <span className="text-muted">Known for <b className="font-semibold text-ink">{c.speciality}</b></span>
                  <Stars rating={c.rating} />
                </div>
                <div className="mt-4 flex gap-2">
                  {theirs.slice(0, 4).map((p) => (
                    <div key={p.slug} className="h-14 w-14 overflow-hidden rounded-lg"><ProductThumb p={p} /></div>
                  ))}
                  {theirs.length > 4 && <div className="grid h-14 w-14 place-items-center rounded-lg bg-cream text-sm font-semibold text-muted">+{theirs.length - 4}</div>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Top rated */}
      <section className="container-page mt-20 md:mt-24">
        <SectionHeading eyebrow="Reordered again and again" title="Most loved on Annamayi" action={<Link href="/search?sort=rating" className="hidden shrink-0 items-center gap-1 text-sm font-semibold hover:text-chilli sm:inline-flex">See all <ArrowRight className="h-4 w-4" /></Link>} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
          {topRated.map((p) => <ProductCard key={p.slug} p={p} />)}
        </div>
      </section>

      {/* Same day + regions */}
      <section className="container-page mt-20 grid gap-6 md:mt-24 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-[24px] bg-leaf p-8 text-paper md:p-10">
          <p className="text-xs font-semibold tracking-[0.14em] text-turmeric uppercase">Hot from the stove</p>
          <h2 className="mt-2 text-3xl leading-tight font-medium md:text-4xl">Fresh meals, delivered the same day</h2>
          <p className="mt-3 max-w-md text-paper/75">Order by 11 am and it arrives for dinner, still in the handi it was cooked in.</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {sameDay.map((p) => (
              <li key={p.slug}>
                <Link href={`/p/${p.slug}`} className="flex items-center gap-3 rounded-xl bg-paper/10 p-2.5 hover:bg-paper/15">
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg"><ProductThumb p={p} /></span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="text-sm text-paper/70">from ₹{p.variants[0].price}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[24px] border border-clay bg-white p-8 md:p-10">
          <p className="eyebrow">Eat your way across India</p>
          <h2 className="mt-2 text-3xl leading-tight font-medium">Shop by region</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {regions.map((r) => {
              const n = products.filter((p) => p.region === r).length;
              return n ? (
                <Link key={r} href={`/search?region=${encodeURIComponent(r)}`} className="rounded-full border border-clay px-4 py-2 text-[15px] hover:border-chilli hover:text-chilli">
                  {r} <span className="text-muted">{n}</span>
                </Link>
              ) : null;
            })}
          </div>
        </div>
      </section>

      {/* Promise */}
      <section className="container-page mt-20 md:mt-24">
        <div className="grid gap-10 border-y border-clay py-14 md:grid-cols-3">
          {[
            { Icon: HandHeart, title: "Real homes, real recipes", text: "No central factory. Each order is cooked in the chef's own kitchen, usually within a day of you placing it." },
            { Icon: BadgeCheck, title: "Every kitchen visited", text: "We check hygiene, storage and FSSAI registration in person before a chef can sell, and again every six months." },
            { Icon: Truck, title: "Packed to travel", text: "Leak-proof jars, insulated boxes for sweets, and free replacements if anything arrives damaged." },
          ].map(({ Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 h-7 w-7 shrink-0 text-chilli" strokeWidth={1.6} />
              <div>
                <h3 className="text-xl font-medium">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sell CTA */}
      <section className="container-page mt-20 md:mt-24">
        <div className="relative overflow-hidden rounded-[28px] bg-chilli px-8 py-14 text-paper md:px-14">
          <svg viewBox="0 0 200 200" className="absolute -top-10 -right-10 h-72 w-72 opacity-15" aria-hidden><circle cx="100" cy="100" r="96" fill="none" stroke="#fbf3e6" strokeWidth="2" strokeDasharray="4 8" /><circle cx="100" cy="100" r="64" fill="none" stroke="#fbf3e6" strokeWidth="2" /></svg>
          <Flame className="h-8 w-8 text-turmeric" />
          <h2 className="mt-4 max-w-2xl text-4xl leading-tight font-medium md:text-5xl">Your family recipe deserves more than one dining table.</h2>
          <p className="mt-4 max-w-xl text-lg text-paper/80">Join {chefs.length} home chefs already earning from their kitchens. We handle payments, delivery and customers. You keep cooking.</p>
          <Link href="/become-a-chef" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-chilli hover:bg-white">Become a home chef <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </>
  );
}

function EmptyShop() {
  return (
    <div className="container-page py-24 text-center">
      <p className="eyebrow">Almost ready</p>
      <h1 className="mt-3 text-4xl">The kitchens are warming up.</h1>
      <p className="mx-auto mt-3 max-w-lg text-ink-soft">No products are live yet. Run <code className="rounded bg-cream px-1.5">npm run db:setup</code> to load the sample kitchens, or register a kitchen and approve it from the admin panel.</p>
      <Link href="/brand/register" className="mt-8 inline-flex h-12 items-center rounded-full bg-chilli px-6 font-semibold text-white">Register a kitchen</Link>
    </div>
  );
}

function DatabaseProblem({ code }: { code: string }) {
  const hint =
    /DATABASE_URL/.test(code) ? "The database settings are missing. Add DATABASE_URL, or DB_HOST, DB_USER, DB_PASSWORD and DB_NAME, to the app's environment variables and redeploy."
    : code === "ER_ACCESS_DENIED_ERROR" ? "MySQL refused the username or password. Check DB_USER and DB_PASSWORD (or DATABASE_URL)."
    : code === "ER_BAD_DB_ERROR" ? "The database name doesn't exist. Check DB_NAME, or create the database in your host's panel."
    : code === "ER_NO_SUCH_TABLE" ? "The tables are still being created. Refresh in a minute."
    : /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EHOSTUNREACH/.test(code) ? "MySQL can't be reached. Check DB_HOST and DB_PORT, and that the database allows connections from this app."
    : "Check the database settings in the app's environment variables and the runtime logs.";
  return (
    <div className="container-page max-w-xl py-24 text-center">
      <p className="eyebrow">Almost ready</p>
      <h1 className="mt-3 text-3xl">The shop can&rsquo;t reach its database yet</h1>
      <p className="mt-3 text-ink-soft">{hint}</p>
      <p className="mt-4 text-xs text-muted">Error: {code}</p>
    </div>
  );
}
