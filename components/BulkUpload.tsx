"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { BULK_COLUMNS, BULK_HELP, buildBulk, parseCsv, templateCsv, type BulkResult } from "@/lib/bulk.ts";
import { bulkImport, type BulkImportResult } from "@/lib/bulk-actions.ts";
import { getCategory } from "@/lib/data.ts";
import { inr } from "@/lib/format.ts";

type Props = {
  /** Admin uploads for a chosen kitchen; kitchens leave this out. */
  brandId?: number;
  existingNames: string[];
  doneHref: string;
};

export default function BulkUpload({ brandId, existingNames, doneHref }: Props) {
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [drag, setDrag] = useState(false);
  const [result, setResult] = useState<BulkImportResult | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const parsed: BulkResult | null = useMemo(() => (file ? buildBulk(parseCsv(file.text), existingNames) : null), [file, existingNames]);
  const good = parsed?.products.filter((p) => !p.errors.length) ?? [];
  const bad = parsed?.products.filter((p) => p.errors.length) ?? [];
  const shown = (onlyProblems ? bad : parsed?.products) ?? [];

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "annamayi-products-template.csv" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function pick(f: File | undefined) {
    setResult(null);
    setFileError(null);
    if (!f) return;
    if (/\.(xlsx|xls|ods|numbers)$/i.test(f.name)) {
      setFile(null);
      setFileError('That\'s a spreadsheet file. In Excel choose File > Save As > "CSV UTF-8 (Comma delimited)", then upload the .csv.');
      return;
    }
    if (f.size > 2_000_000) { setFile(null); setFileError("The file is larger than 2 MB. Split it into smaller files."); return; }
    setFile({ name: f.name, text: await f.text() });
    setOnlyProblems(false);
  }

  function reset() {
    setFile(null); setResult(null); setFileError(null);
    if (input.current) input.current.value = "";
  }

  if (result?.ok)
    return (
      <div className="rounded-2xl border border-leaf/30 bg-leaf-soft p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-leaf" />
        <p className="mt-3 text-xl font-semibold">{result.imported} product{result.imported === 1 ? "" : "s"} uploaded with {result.sizes} sizes</p>
        <p className="mt-1 text-ink-soft">
          They're waiting for review by the Annamayi team and will appear in the shop once approved.
          {result.skipped > 0 && ` ${result.skipped} product${result.skipped === 1 ? " was" : "s were"} skipped because of errors.`}
          {" "}Add photos from each product's edit page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href={doneHref} className="inline-flex h-11 items-center rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep">View products</Link>
          <button type="button" onClick={reset} className="h-11 rounded-full border border-clay bg-white px-6 font-semibold hover:border-ink">Upload another file</button>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      {/* Step 1 */}
      <section className="rounded-2xl border border-clay bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">1. Fill in the template</h2>
            <p className="mt-1 max-w-xl text-sm text-ink-soft">One row per size. To give a product more sizes, repeat its name on the next row and fill only size, price, MRP, in_stock and stock. Open it in Excel or Google Sheets and save it as <b>CSV</b>.</p>
          </div>
          <button type="button" onClick={downloadTemplate} className="inline-flex h-10 items-center gap-2 rounded-full border border-ink px-4 text-sm font-semibold hover:bg-ink hover:text-paper">
            <Download className="h-4 w-4" /> Download template
          </button>
        </div>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-medium text-chilli">What goes in each column</summary>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-[max-content_1fr]">
            {BULK_COLUMNS.map((c) => (
              <div key={c} className="contents">
                <dt className="font-mono text-[13px] text-ink">{c}{["name", "category", "region", "shelf_life", "description", "ingredients", "size", "price"].includes(c) && <span className="text-chilli">*</span>}</dt>
                <dd className="text-muted">{BULK_HELP[c]}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>

      {/* Step 2 */}
      <section className="rounded-2xl border border-clay bg-white p-6">
        <h2 className="text-lg font-semibold">2. Upload your file</h2>
        {!file ? (
          <label
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]); }}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${drag ? "border-chilli bg-chilli/5" : "border-clay hover:border-ink/40"}`}
          >
            <Upload className="h-7 w-7 text-muted" />
            <span className="mt-2 font-semibold">Drop your CSV here, or <span className="text-chilli underline underline-offset-4">choose a file</span></span>
            <span className="mt-1 text-sm text-muted">Up to 1,000 rows</span>
            <input ref={input} type="file" accept=".csv,text/csv,.xlsx,.xls" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-cream px-4 py-3">
            <FileSpreadsheet className="h-5 w-5 text-leaf" />
            <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"><X className="h-4 w-4" /> Remove</button>
          </div>
        )}
        {fileError && <p className="mt-3 flex items-start gap-2 text-sm text-chilli"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{fileError}</p>}
      </section>

      {/* Step 3 */}
      {parsed && (
        <section className="rounded-2xl border border-clay bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-clay p-6">
            <div>
              <h2 className="text-lg font-semibold">3. Check and import</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {parsed.products.length} products · {parsed.products.reduce((n, p) => n + p.variants.length, 0)} sizes ·{" "}
                <span className="font-semibold text-leaf">{good.length} ready</span>
                {bad.length > 0 && <> · <span className="font-semibold text-chilli">{bad.length} need fixes</span></>}
              </p>
            </div>
            {bad.length > 0 && good.length > 0 && (
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="h-4 w-4 accent-chilli" /> Show only problems
              </label>
            )}
          </div>

          {parsed.fileErrors.length > 0 && (
            <ul className="space-y-1 border-b border-clay bg-turmeric-soft/50 px-6 py-3 text-sm">
              {parsed.fileErrors.map((e) => <li key={e} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />{e}</li>)}
            </ul>
          )}

          {shown.length > 0 && (
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-cream text-xs tracking-wide text-muted uppercase">
                  <tr><th className="w-10 px-4 py-2.5" /><th className="px-2 py-2.5">Product</th><th className="px-2 py-2.5">Sizes</th><th className="px-2 py-2.5">Rows</th><th className="px-4 py-2.5">Issues</th></tr>
                </thead>
                <tbody className="divide-y divide-clay">
                  {shown.map((p) => (
                    <tr key={p.rows[0]} className={p.errors.length ? "bg-chilli/[0.03]" : ""}>
                      <td className="px-4 py-3 align-top">{p.errors.length ? <AlertTriangle className="h-4 w-4 text-chilli" aria-label="Needs fixes" /> : <CheckCircle2 className="h-4 w-4 text-leaf" aria-label="Ready" />}</td>
                      <td className="px-2 py-3 align-top">
                        <span className="block font-semibold">{p.name}</span>
                        <span className="block text-xs text-muted">{[getCategory(p.category)?.name, p.region, p.diet === "veg" ? "Veg" : p.diet === "egg" ? "Egg" : "Non-veg", p.shelfLife].filter(Boolean).join(" · ")}</span>
                      </td>
                      <td className="px-2 py-3 align-top">
                        <span className="flex flex-wrap gap-1">
                          {p.variants.map((v) => <span key={v.row} className="rounded bg-cream px-1.5 py-0.5 text-xs whitespace-nowrap">{v.label} · {Number.isFinite(v.price) ? inr(v.price) : "?"}{!v.inStock ? " · paused" : v.stock != null ? ` · ${v.stock} left` : ""}</span>)}
                        </span>
                      </td>
                      <td className="px-2 py-3 align-top text-xs whitespace-nowrap text-muted">{p.rows.length > 1 ? `${p.rows[0]}–${p.rows[p.rows.length - 1]}` : p.rows[0]}</td>
                      <td className="px-4 py-3 align-top">
                        {p.errors.length ? <ul className="space-y-0.5 text-chilli">{p.errors.map((e) => <li key={e}>{e}</li>)}</ul> : <span className="text-leaf">Ready</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-clay p-6">
            <p className="text-sm text-muted">{bad.length > 0 ? "Products with problems are skipped. Fix them in your file and upload it again later." : "Imported products go to the Annamayi team for review before they appear in the shop."}</p>
            <button
              type="button"
              disabled={!good.length || pending}
              onClick={() => start(async () => setResult(await bulkImport(file!.text, brandId)))}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-chilli px-6 font-semibold text-white hover:bg-chilli-deep disabled:opacity-50"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Import {good.length} product{good.length === 1 ? "" : "s"}
            </button>
          </div>
          {result && !result.ok && <p className="px-6 pb-6 text-sm text-chilli">{result.error}</p>}
        </section>
      )}
    </div>
  );
}
