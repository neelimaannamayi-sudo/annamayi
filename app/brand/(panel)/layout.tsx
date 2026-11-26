import { redirect } from "next/navigation";
import PanelShell from "@/components/PanelShell.tsx";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";

export const dynamic = "force-dynamic";

export default async function BrandPanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireRole("brand");
  const b = await brandForUser(u.id);
  if (!b) redirect("/brand/register");
  return (
    <PanelShell label="Kitchen dashboard" title={b.kitchen_name} nav={[["/brand", "Products"], ["/brand/orders", "Orders"], ["/brand/reviews", "Reviews"], ["/brand/products/new", "Add a product"], ["/brand/products/bulk", "Bulk upload"], ["/brand/profile", "Brand profile"], [`/chef/${b.slug}`, "View my shop page"]]}>
      {children}
    </PanelShell>
  );
}
