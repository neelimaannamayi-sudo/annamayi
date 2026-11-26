import { notFound } from "next/navigation";
import ProductForm from "@/components/forms/ProductForm.tsx";
import { deleteProduct, saveProduct } from "@/lib/brand-actions.ts";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser, productById } from "@/lib/catalog.ts";
import { StatusPill } from "@/components/PanelShell.tsx";
import { one } from "@/lib/db.ts";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  const p = await productById(Number((await params).id));
  if (!p || p.chef !== b.slug) notFound();
  const note = await one<{ admin_note: string | null }>("SELECT admin_note FROM products WHERE id = ?", [p.id]);
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{p.name}</h1><StatusPill status={p.status ?? "pending"} /></div>
      {p.status === "rejected" && note?.admin_note && <p className="mb-6 rounded-lg bg-chilli/10 px-4 py-3 text-sm text-chilli"><b>From our team:</b> {note.admin_note}</p>}
      <ProductForm action={saveProduct} product={p} defaultRegion={b.region} />
      <form action={deleteProduct} className="mt-10 border-t border-clay pt-6">
        <input type="hidden" name="id" value={p.id} />
        <button className="text-sm font-semibold text-muted hover:text-chilli">Delete this product</button>
      </form>
    </div>
  );
}
