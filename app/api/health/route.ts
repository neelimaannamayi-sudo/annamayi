import { q } from "@/lib/db.ts";

export const dynamic = "force-dynamic";

/** Health check for hosts and uptime monitors: always 200 while the server runs; `db` says whether MySQL answers. */
export async function GET() {
  let db = "ok";
  try { await q("SELECT 1 FROM products LIMIT 1"); } catch (e) { db = (e as { code?: string }).code ?? "error"; }
  return Response.json({ ok: true, db }, { headers: { "Cache-Control": "no-store" } });
}
