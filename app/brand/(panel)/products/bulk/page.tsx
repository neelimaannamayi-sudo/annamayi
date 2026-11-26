import BulkUpload from "@/components/BulkUpload.tsx";
import { existingProductNames } from "@/lib/bulk-actions.ts";

export const metadata = { title: "Bulk upload products" };

export default async function BrandBulkUpload() {
  const names = await existingProductNames();
  return (
    <div>
      <h1 className="text-3xl">Bulk upload products</h1>
      <p className="mt-1 mb-8 text-muted">Add many products at once from a spreadsheet.</p>
      <BulkUpload existingNames={names} doneHref="/brand" />
    </div>
  );
}
