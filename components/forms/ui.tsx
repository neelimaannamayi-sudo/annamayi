"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

export function Input({ label, name, hint, className = "", defaultValue, ...rest }: { label: string; name: string; hint?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input name={name} defaultValue={defaultValue} {...rest} className="h-11 w-full rounded-lg border border-clay bg-white px-3 text-[15px] focus:border-ink focus:outline-none" />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Textarea({ label, name, hint, className = "", ...rest }: { label: string; name: string; hint?: string; className?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <textarea name={name} rows={3} {...rest} className="w-full rounded-lg border border-clay bg-white px-3 py-2.5 text-[15px] focus:border-ink focus:outline-none" />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, options, className = "", ...rest }: { label: string; name: string; options: [string, string][]; className?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <select name={name} {...rest} className="h-11 w-full rounded-lg border border-clay bg-white px-3 text-[15px] focus:border-ink focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function Submit({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep disabled:opacity-60 ${className}`}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

export function FormError({ error }: { error?: string }) {
  return error ? <p role="alert" className="rounded-lg bg-chilli/8 px-3 py-2.5 text-sm text-chilli">{error}</p> : null;
}
