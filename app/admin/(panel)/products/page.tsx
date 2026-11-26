import { productsByStatus } from "@/lib/catalog.ts";
import { ProductAdminRow } from "@/components/AdminRows.tsx";

export const metadata = { title: "All products" };

export default async function AdminProducts() {
  const [pending, live, rejected] = await Promise.all([productsByStatus("pending"), productsByStatus("live"), productsByStatus("rejected")]);
  const all = [...pending, ...live, ...rejected];
  return (
    <div>
      <h1 className="mb-6 text-3xl">All products <span className="text-lg font-normal text-muted">({all.length})</span></h1>
      <ul className="divide-y divide-clay rounded-2xl border border-clay bg-white">{all.map((p) => <ProductAdminRow key={p.id} p={p} />)}</ul>
    </div>
  );
}
