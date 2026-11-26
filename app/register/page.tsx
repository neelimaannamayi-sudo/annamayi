import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell.tsx";
import { CustomerRegisterForm } from "@/components/forms/AuthForms.tsx";
import { registerCustomer } from "@/lib/auth/actions.ts";
import { currentUser, homePath } from "@/lib/auth/session.ts";

export const metadata = { title: "Create an account" };

export default async function Register() {
  const u = await currentUser();
  if (u) redirect(homePath[u.role]);
  return (
    <AuthShell eyebrow="Join Annamayi" title="Create your account" intro="Save addresses, track orders and reorder your favourites." footer={<p>Already have an account? <Link href="/login" className="font-semibold text-chilli">Sign in</Link></p>}>
      <CustomerRegisterForm action={registerCustomer} />
    </AuthShell>
  );
}
