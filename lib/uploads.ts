import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

/**
 * Product photos are stored on disk and served by app/uploads/[file]/route.ts at /uploads/<name>.
 * They go in public/assets/uploads, the folder hosts such as GoDaddy Node.js Hosting keep between deployments.
 * Photos saved by older versions in ./uploads are still served. Override with UPLOAD_DIR.
 */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "assets", "uploads");
export const LEGACY_UPLOAD_DIR = path.join(process.cwd(), "uploads");
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_BYTES = 4 * 1024 * 1024;

const MAGIC: Record<string, (b: Buffer) => boolean> = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8,
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  webp: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
};

export async function saveImage(file: File): Promise<{ url?: string; error?: string }> {
  const ext = TYPES[file.type];
  if (!ext) return { error: "Photos must be JPG, PNG or WebP." };
  if (file.size > MAX_BYTES) return { error: "Photos must be under 4 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  if (!MAGIC[ext](buf)) return { error: "That file doesn't look like a real image." };
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return { url: `/uploads/${name}` };
}

export async function deleteImage(url: string | null | undefined) {
  const m = url?.match(/^\/uploads\/([a-z0-9-]+\.(?:jpg|png|webp))$/);
  if (m) {
    await unlink(path.join(UPLOAD_DIR, m[1])).catch(() => {});
    await unlink(path.join(LEGACY_UPLOAD_DIR, m[1])).catch(() => {});
  }
}
