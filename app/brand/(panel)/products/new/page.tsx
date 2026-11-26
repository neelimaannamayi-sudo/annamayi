import ProductForm from "@/components/forms/ProductForm.tsx";
import { saveProduct } from "@/lib/brand-actions.ts";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";

export const metadata = { title: "Add a product" };

export default async function NewProduct() {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  return (
    <div>
      <h1 className="mb-8 text-3xl">Add a product</h1>
      <ProductForm action={saveProduct} defaultRegion={b.region} />
    </div>
  );
}
