import BulkUpload from "@/components/BulkUpload.tsx";
import { existingProductNames } from "@/lib/bulk-actions.ts";
import { q } from "@/lib/db.ts";

export const metadata = { title: "Bulk upload products" };

export default async function AdminBulkUpload({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const { brand } = await searchParams;
  const brands = await q<{ id: number; kitchen_name: string; city: string; status: string }>("SELECT id, kitchen_name, city, status FROM brands ORDER BY kitchen_name");
  const chosen = brands.find((b) => b.id === Number(brand));
  const names = chosen ? await existingProductNames(chosen.id) : [];
  return (
    <div>
      <h1 className="text-3xl">Bulk upload products</h1>
      <p className="mt-1 mb-6 text-muted">Upload a spreadsheet of products on behalf of a kitchen. They arrive as pending, ready for your review.</p>
      <form className="mb-8 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Kitchen</span>
          <select name="brand" defaultValue={chosen?.id ?? ""} className="h-11 min-w-72 rounded-lg border border-clay bg-white px-3 focus:border-ink focus:outline-none">
            <option value="" disabled>Choose a kitchen…</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.kitchen_name} · {b.city}{b.status !== "approved" ? ` (${b.status})` : ""}</option>)}
          </select>
        </label>
        <button className="h-11 rounded-full bg-ink px-5 font-semibold text-paper hover:bg-chilli">Continue</button>
      </form>
      {chosen ? <BulkUpload key={chosen.id} brandId={chosen.id} existingNames={names} doneHref="/admin" /> : <p className="rounded-2xl border border-dashed border-clay py-12 text-center text-muted">Choose a kitchen to start.</p>}
    </div>
  );
}
