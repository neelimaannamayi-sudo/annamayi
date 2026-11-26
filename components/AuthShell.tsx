import Link from "next/link";

export default function AuthShell({ eyebrow, title, intro, children, footer, wide = false }: { eyebrow: string; title: React.ReactNode; intro?: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <div className="container-page py-14 md:py-20">
      <div className={`mx-auto ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-4xl leading-tight font-medium">{title}</h1>
        {intro && <p className="mt-3 text-ink-soft">{intro}</p>}
        <div className="mt-8 rounded-3xl border border-clay bg-white p-6 md:p-8">{children}</div>
        {footer && <div className="mt-6 space-y-2 text-center text-sm text-muted">{footer}</div>}
        <p className="mt-8 text-center text-xs text-muted"><Link href="/" className="hover:text-ink">← Back to the shop</Link></p>
      </div>
    </div>
  );
}
