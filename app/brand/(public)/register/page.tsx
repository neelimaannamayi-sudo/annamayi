import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell.tsx";
import { BrandRegisterForm } from "@/components/forms/AuthForms.tsx";
import { registerBrand } from "@/lib/auth/actions.ts";
import { currentUser, homePath } from "@/lib/auth/session.ts";

export const metadata = { title: "Register your kitchen" };

export default async function BrandRegister() {
  const u = await currentUser();
  if (u) redirect(homePath[u.role]);
  return (
    <AuthShell wide eyebrow="Sell on Annamayi" title={<>Register your <em className="text-chilli italic">kitchen</em></>} intro="It takes about five minutes. You can add products straight away; they go live once our team approves your kitchen.">
      <BrandRegisterForm action={registerBrand} />
    </AuthShell>
  );
}
