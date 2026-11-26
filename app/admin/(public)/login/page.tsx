import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell.tsx";
import { LoginForm } from "@/components/forms/AuthForms.tsx";
import { login } from "@/lib/auth/actions.ts";
import { currentUser, homePath } from "@/lib/auth/session.ts";

export const metadata = { title: "Admin sign-in", robots: { index: false } };

export default async function AdminLogin() {
  const u = await currentUser();
  if (u) redirect(homePath[u.role]);
  return (
    <AuthShell eyebrow="Annamayi team" title="Admin sign-in">
      <LoginForm action={login.bind(null, "admin")} />
    </AuthShell>
  );
}
