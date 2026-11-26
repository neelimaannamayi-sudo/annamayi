import Link from "next/link";
import { LogOut } from "lucide-react";
import { logout } from "@/lib/auth/actions.ts";

export default function PanelShell({ label, title, nav, children }: { label: string; title: string; nav: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[220px_1fr]">
      <aside className="lg:sticky lg:top-44 lg:self-start">
        <p className="eyebrow">{label}</p>
        <p className="mt-1 text-lg leading-tight font-semibold">{title}</p>
        <nav className="mt-5 flex gap-1 overflow-x-auto lg:flex-col">
          {nav.map(([href, l]) => <Link key={href} href={href} className="shrink-0 rounded-lg px-3 py-2 text-[15px] font-medium text-ink-soft hover:bg-cream hover:text-ink">{l}</Link>)}
          <form action={logout}><button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[15px] font-medium text-muted hover:bg-cream hover:text-chilli"><LogOut className="h-4 w-4" /> Sign out</button></form>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    live: "bg-leaf-soft text-leaf", approved: "bg-leaf-soft text-leaf",
    pending: "bg-turmeric-soft text-[#7a4f06]", draft: "bg-cream text-muted",
    rejected: "bg-chilli/10 text-chilli", suspended: "bg-chilli/10 text-chilli",
  };
  const label: Record<string, string> = { live: "Live", approved: "Approved", pending: "In review", draft: "Draft", rejected: "Changes needed", suspended: "Suspended" };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status] ?? "bg-cream"}`}>{label[status] ?? status}</span>;
}
