import { readFile } from "node:fs/promises";
import path from "node:path";
import { LEGACY_UPLOAD_DIR, UPLOAD_DIR } from "@/lib/uploads.ts";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = file.match(/^[a-z0-9-]+\.(jpg|png|webp)$/);
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(UPLOAD_DIR, file)).catch(() => readFile(path.join(LEGACY_UPLOAD_DIR, file)));
    return new Response(data, { headers: { "Content-Type": MIME[m[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
