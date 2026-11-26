import { q } from "@/lib/db.ts";
import { productsByStatus, type BrandRow } from "@/lib/catalog.ts";
import { BrandAdminRow, ProductAdminRow } from "@/components/AdminRows.tsx";

export const metadata = { title: "Admin" };

export default async function AdminHome() {
  const [brands, products, stats] = await Promise.all([
    q<BrandRow>("SELECT * FROM brands WHERE status = 'pending' ORDER BY created_at"),
    productsByStatus("pending"),
    q<{ k: string; n: number }>(`SELECT 'customers' k, COUNT(*) n FROM users WHERE role='customer'
      UNION ALL SELECT 'kitchens', COUNT(*) FROM brands WHERE status='approved'
      UNION ALL SELECT 'live', COUNT(*) FROM products WHERE status='live'`),
  ]);
  const s = Object.fromEntries(stats.map((r) => [r.k, r.n]));
  return (
    <div className="space-y-12">
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[["Kitchens waiting", brands.length], ["Products waiting", products.length], ["Live kitchens", s.kitchens], ["Live products", s.live]].map(([k, n]) => (
          <div key={k} className="rounded-2xl border border-clay bg-white p-5"><dd className="text-3xl font-semibold">{n}</dd><dt className="text-sm text-muted">{k}</dt></div>
        ))}
      </dl>
      <section>
        <h2 className="mb-4 text-2xl">Kitchens waiting for approval</h2>
        {brands.length ? <ul className="divide-y divide-clay rounded-2xl border border-clay bg-white">{brands.map((b) => <BrandAdminRow key={b.id} b={b} />)}</ul> : <p className="text-muted">None right now.</p>}
      </section>
      <section>
        <h2 className="mb-4 text-2xl">Products waiting for review</h2>
        {products.length ? <ul className="divide-y divide-clay rounded-2xl border border-clay bg-white">{products.map((p) => <ProductAdminRow key={p.id} p={p} />)}</ul> : <p className="text-muted">None right now.</p>}
      </section>
    </div>
  );
}
