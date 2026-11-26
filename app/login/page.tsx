import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell.tsx";
import { LoginForm } from "@/components/forms/AuthForms.tsx";
import { login } from "@/lib/auth/actions.ts";
import { currentUser, homePath } from "@/lib/auth/session.ts";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const u = await currentUser();
  if (u) redirect(homePath[u.role]);
  const { next } = await searchParams;
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in to Annamayi" footer={<>
      <p>New here? <Link href="/register" className="font-semibold text-chilli">Create an account</Link></p>
      <p>Cook for us? <Link href="/brand/login" className="font-semibold text-ink hover:text-chilli">Kitchen sign-in</Link></p>
    </>}>
      <LoginForm action={login.bind(null, "customer")} next={next} />
    </AuthShell>
  );
}
