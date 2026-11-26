import { q } from "@/lib/db.ts";
import type { BrandRow } from "@/lib/catalog.ts";
import { BrandAdminRow } from "@/components/AdminRows.tsx";

export const metadata = { title: "All kitchens" };

export default async function AdminBrands() {
  const brands = await q<BrandRow>("SELECT * FROM brands ORDER BY FIELD(status,'pending','approved','suspended','rejected'), kitchen_name");
  return (
    <div>
      <h1 className="mb-6 text-3xl">All kitchens <span className="text-lg font-normal text-muted">({brands.length})</span></h1>
      <ul className="divide-y divide-clay rounded-2xl border border-clay bg-white">{brands.map((b) => <BrandAdminRow key={b.id} b={b} />)}</ul>
    </div>
  );
}
