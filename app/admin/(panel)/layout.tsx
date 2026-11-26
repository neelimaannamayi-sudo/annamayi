import PanelShell from "@/components/PanelShell.tsx";
import { requireRole } from "@/lib/auth/session.ts";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireRole("admin");
  return (
    <PanelShell label="Admin" title={u.name} nav={[["/admin", "Needs review"], ["/admin/brands", "All kitchens"], ["/admin/products", "All products"], ["/admin/products/bulk", "Bulk upload"], ["/admin/reviews", "Reviews"], ["/admin/users", "Users"]]}>
      {children}
    </PanelShell>
  );
}
