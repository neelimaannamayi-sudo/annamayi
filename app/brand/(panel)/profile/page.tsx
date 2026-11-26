import BrandProfileForm from "@/components/forms/BrandProfileForm.tsx";
import { saveBrandProfile } from "@/lib/brand-actions.ts";
import { requireRole } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";
import { StatusPill } from "@/components/PanelShell.tsx";

export const metadata = { title: "Brand profile" };

export default async function Profile() {
  const u = await requireRole("brand");
  const b = (await brandForUser(u.id))!;
  return (
    <div className="max-w-2xl">
      <div className="mb-8 flex items-center gap-3"><h1 className="text-3xl">Brand profile</h1><StatusPill status={b.status} /></div>
      <p className="mb-6 text-sm text-muted">Signed in as {u.email}</p>
      <BrandProfileForm action={saveBrandProfile} brand={b} />
    </div>
  );
}
