import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell.tsx";
import { LoginForm } from "@/components/forms/AuthForms.tsx";
import { login } from "@/lib/auth/actions.ts";
import { currentUser, homePath } from "@/lib/auth/session.ts";

export const metadata = { title: "Kitchen sign-in" };

export default async function BrandLogin() {
  const u = await currentUser();
  if (u) redirect(homePath[u.role]);
  return (
    <AuthShell eyebrow="For home chefs" title="Kitchen sign-in" intro="Manage your products, prices and stock." footer={<p>Not selling yet? <Link href="/brand/register" className="font-semibold text-chilli">Register your kitchen</Link></p>}>
      <LoginForm action={login.bind(null, "brand")} />
    </AuthShell>
  );
}
