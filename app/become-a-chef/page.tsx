import { BadgeCheck, IndianRupee, PackageCheck, Users } from "lucide-react";
export const metadata = { title: "Become a home chef" };
const steps = [
  ["Tell us about your kitchen", "Share what you cook, your city, and a few photos. Takes ten minutes."],
  ["We visit and verify", "A food-safety partner checks your kitchen and helps you get FSSAI registration if you don't have it."],
  ["List your first recipes", "Set your prices, sizes and how many orders you can take a day. We photograph your food for free."],
  ["Cook, pack, get paid", "We send pickup partners and insulated packaging. Payouts land in your bank every Monday."],
];
export default function BecomeChef() {
  return (
    <div>
      <section className="bg-cream">
        <div className="container-page grid gap-10 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="eyebrow">For home cooks</p>
            <h1 className="mt-3 text-5xl leading-[1.05] font-medium md:text-6xl">Turn your kitchen into a <em className="text-chilli italic">small business.</em></h1>
            <p className="mt-5 max-w-lg text-lg text-ink-soft">No shop, no investment, no tech skills needed. You cook what you already cook. We bring the customers, payments and delivery.</p>
            <a href="/brand/register" className="mt-8 inline-flex h-12 items-center rounded-full bg-chilli px-6 font-semibold text-white">Register your kitchen</a>
          </div>
          <dl className="grid grid-cols-2 gap-4 self-center">
            {[[IndianRupee, "₹28,000", "average monthly earnings of our chefs"], [Users, "18,000+", "orders delivered so far"], [PackageCheck, "85%", "of what you charge goes to you"], [BadgeCheck, "0", "joining fee"]].map(([I, n, l]) => {
              const Icon = I as typeof Users;
              return <div key={l as string} className="rounded-2xl border border-clay bg-white p-5"><Icon className="h-5 w-5 text-chilli" /><dd className="mt-3 font-display text-3xl">{n as string}</dd><dt className="text-sm text-muted">{l as string}</dt></div>;
            })}
          </dl>
        </div>
      </section>
      <section id="safety" className="container-page py-16">
        <h2 className="text-3xl font-medium md:text-4xl">How it works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t}><span className="font-display text-5xl text-chilli/30">0{i + 1}</span><h3 className="mt-2 text-xl font-medium">{t}</h3><p className="mt-2 leading-relaxed text-ink-soft">{d}</p></li>
          ))}
        </ol>
      </section>
      <section className="container-page text-center">
        <a href="/brand/register" className="inline-flex h-12 items-center rounded-full bg-chilli px-6 font-semibold text-white">Register your kitchen</a>
        <p className="mt-3 text-sm text-muted">Already selling? <a href="/brand/login" className="font-semibold text-ink hover:text-chilli">Kitchen sign-in</a></p>
      </section>
    </div>
  );
}
