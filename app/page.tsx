import Link from "next/link";
import { ArrowRight, BadgeCheck, Droplets, Flame, HandHeart, Leaf, Store, Truck } from "lucide-react";
import { comingSoonCategories, liveCategories, type Product } from "@/lib/data.ts";
import { approvedBrands, liveProducts } from "@/lib/catalog.ts";
import ProductThumb from "@/components/ProductThumb.tsx";
import ProductCard from "@/components/ProductCard.tsx";
import { tones } from "@/components/ProductArt.tsx";
import { CategoryTileArt, ComingSoonArt, HeroScene } from "@/components/art/Scenes.tsx";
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
  if (!products.length) return <EmptyShop />;
  const inCategory = (slug: string) => products.filter((p) => p.category === slug);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-12 pt-10 pb-16 md:pt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pb-20">
          <div>
            <p className="eyebrow mb-5">Now open · Andhra pickles &amp; home-baked cookies</p>
            <h1 className="text-[2.75rem] leading-[1.02] font-medium sm:text-6xl lg:text-[4.2rem]">
              Food that tastes like <em className="font-normal text-chilli italic">someone&rsquo;s home.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Gongura, pandu mirchi, usiri and more, made the way Andhra homes make them, plus cookies baked fresh in small trays.
              Annamayi is a marketplace for home-made food: we open with our own kitchen, and more home kitchens are joining soon.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/c/pickles" className="inline-flex h-12 items-center gap-2 rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep">Shop pickles <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/c/cookies" className="inline-flex h-12 items-center rounded-full border border-ink/15 px-6 font-semibold hover:border-ink">Shop cookies</Link>
            </div>
            <ul className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-clay border-y border-clay py-5 text-[13px] text-ink-soft">
              {[[Leaf, "No preservatives"], [Droplets, "Cold-pressed oils"], [Truck, "Ships across India"]].map(([Icon, label]) => {
                const I = Icon as typeof Leaf;
                return <li key={label as string} className="flex flex-col gap-1.5 px-4 first:pl-0"><I className="h-5 w-5 text-chilli" strokeWidth={1.7} /><span className="font-semibold text-ink">{label as string}</span></li>;
              })}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-[28px] shadow-[0_40px_80px_-40px_rgba(60,20,10,.55)]">
            <div className="aspect-[760/430]"><HeroScene /></div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page">
        <SectionHeading eyebrow="The pantry" title="What are you hungry for?" />
        <div className="grid gap-4 md:grid-cols-2">
          {liveCategories.map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="group relative overflow-hidden rounded-[22px] border border-clay bg-white transition hover:-translate-y-0.5 hover:shadow-xl">
              <div className="aspect-[5/3] overflow-hidden"><div className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"><CategoryTileArt slug={c.slug} /></div></div>
              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="text-2xl font-medium">{c.name}</h3>
                  <p className="text-sm text-muted">{c.note} · {inCategory(c.slug).length} to choose from</p>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-chilli text-white transition group-hover:translate-x-1"><ArrowRight className="h-5 w-5" /></span>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {comingSoonCategories.map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="group overflow-hidden rounded-2xl border border-dashed border-clay bg-white/60">
              <div className="aspect-[5/4] overflow-hidden opacity-75 grayscale-[35%] transition group-hover:opacity-100 group-hover:grayscale-0"><ComingSoonArt slug={c.slug} /></div>
              <div className="p-3">
                <h3 className="font-sans text-[14px] font-semibold tracking-normal">{c.name}</h3>
                <p className="text-xs font-semibold tracking-wide text-chilli uppercase">Coming soon</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Ranges */}
      {liveCategories.map((c, i) => {
        const items = inCategory(c.slug);
        if (!items.length) return null;
        return (
          <section key={c.slug} className={i === 0 ? "mt-20 bg-cream py-16 md:mt-24" : "container-page mt-20 md:mt-24"}>
            <div className={i === 0 ? "container-page" : ""}>
              <SectionHeading
                eyebrow={c.slug === "pickles" ? "Made the Andhra way" : "Fresh from the oven"}
                title={c.slug === "pickles" ? <>The pickle <em className="text-chilli italic">shelf</em></> : <>The cookie <em className="text-chilli italic">jar</em></>}
                action={<Link href={`/c/${c.slug}`} className="hidden shrink-0 items-center gap-1 text-sm font-semibold hover:text-chilli sm:inline-flex">See all {c.name.toLowerCase()} <ArrowRight className="h-4 w-4" /></Link>}
              />
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
                {items.slice(0, 8).map((p) => <ProductCard key={p.slug} p={p} />)}
              </div>
            </div>
          </section>
        );
      })}

      {/* Kitchens */}
      <section id="kitchens" className="container-page mt-20 scroll-mt-40 md:mt-24">
        <SectionHeading eyebrow="The people behind the food" title="Kitchens on Annamayi" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {chefs.slice(0, 5).map((c, i) => {
            const theirs = products.filter((p) => p.chef === c.slug);
            return (
              <Link key={c.slug} href={`/chef/${c.slug}`} className="group flex flex-col rounded-[20px] border border-clay bg-white p-6 transition hover:border-ink/30 hover:shadow-lg">
                <div className="flex items-center gap-4">
                  {c.slug === "annamayi"
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src="/logo-mark.svg" alt="" width={56} height={56} className="h-14 w-14" />
                    : <ChefAvatar initials={c.initials} size={56} tone={Object.values(tones)[i % 6].bg} />}
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-xl leading-tight font-medium">{c.kitchen}{c.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-leaf" aria-label="Verified kitchen" />}</h3>
                    <p className="text-sm text-muted">{c.slug === "annamayi" ? "Our own kitchen" : c.name} · {c.city}</p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{c.story}</p>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-clay pt-4 text-sm">
                  <span className="text-muted">Known for <b className="font-semibold text-ink">{c.speciality}</b></span>
                  <Stars rating={c.rating} reviews={c.rating ? undefined : 0} />
                </div>
                <div className="mt-4 flex gap-2">
                  {theirs.slice(0, 4).map((p) => (
                    <div key={p.slug} className="h-14 w-14 overflow-hidden rounded-lg bg-cream"><ProductThumb p={p} /></div>
                  ))}
                  {theirs.length > 4 && <div className="grid h-14 w-14 place-items-center rounded-lg bg-cream text-sm font-semibold text-muted">+{theirs.length - 4}</div>}
                </div>
              </Link>
            );
          })}
          <Link href="/become-a-chef" className="flex flex-col justify-center rounded-[20px] border-2 border-dashed border-clay p-6 transition hover:border-chilli">
            <Store className="h-8 w-8 text-chilli" strokeWidth={1.6} />
            <h3 className="mt-4 text-xl font-medium">More kitchens are joining</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">Home cooks are registering now and will open their shops here soon. Cook something your family is known for? Register your kitchen.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-chilli">Register your kitchen <ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </section>

      {/* Promise */}
      <section className="container-page mt-20 md:mt-24">
        <div className="grid gap-10 border-y border-clay py-14 md:grid-cols-3">
          {[
            { Icon: HandHeart, title: "Home recipes, small batches", text: "No factory lines. Pickles are made in small batches and cookies are baked after you order, so everything reaches you fresh." },
            { Icon: BadgeCheck, title: "Every kitchen checked", text: "Each kitchen on Annamayi is visited and its FSSAI registration checked before it can sell, and again every six months." },
            { Icon: Truck, title: "Packed to travel", text: "Leak-proof jars, sealed cookie packs and sturdy boxes. If anything arrives damaged, we replace it free." },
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
          <Flame className="relative h-8 w-8 text-turmeric" />
          <h2 className="relative mt-4 max-w-2xl text-4xl leading-tight font-medium md:text-5xl">Your family recipe deserves more than one dining table.</h2>
          <p className="relative mt-4 max-w-xl text-lg text-paper/80">Kitchen registrations are open. We handle payments, delivery and customers. You keep cooking.</p>
          <Link href="/become-a-chef" className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-chilli hover:bg-white">Become a home chef <ArrowRight className="h-4 w-4" /></Link>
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
