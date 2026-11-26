/* Speech-to-text for the voice assistant: the browser records what the shopper said (until they pause) and posts
   the audio here; we send it to Sarvam AI (Saaras v4), which detects the language by itself.
   Returns { text, lang } — lang is a code like "te-IN", or null. The Sarvam key stays on the server. */

import { liveProducts } from "@/lib/catalog.ts";

export const dynamic = "force-dynamic";

const ENDPOINT = "https://api.sarvam.ai/speech-to-text";
const MAX_BYTES = 3_000_000; // ~30 s of compressed speech; Sarvam's REST limit is 30 s

const RATE = { windowMs: 10 * 60_000, max: Number(process.env.VOICE_RATE_LIMIT) || 200 };
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE.windowMs)) hits.delete(k);
  return recent.length > RATE.max;
}

const fail = (error: string, status: number) => Response.json({ error }, { status });
const EXT: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav" };

export async function POST(req: Request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return fail("Voice recognition isn't set up.", 503);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return fail("Too many requests.", 429);

  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!EXT[type]) return fail("Unsupported audio.", 415);
  const audio = await req.arrayBuffer();
  if (audio.byteLength > MAX_BYTES) return fail("That was too long. Please say it in shorter parts.", 413);
  if (audio.byteLength < 800) return Response.json({ text: "", lang: null }); // nothing recorded

  const form = new FormData();
  form.append("file", new Blob([audio], { type }), `speech.${EXT[type]}`);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");          // English words stay English, Indian words in their own script
  form.append("language_code", "unknown"); // auto-detect the language
  // Product names as hints, so "Avakaya" or "Gongura" are heard correctly.
  const names = (await liveProducts().catch(() => [])).map((p) => p.name).filter((n) => n.length <= 64);
  if (names.length) form.append("keyterms", JSON.stringify([...new Set(names)].slice(0, 50)));

  let res: Response;
  try {
    res = await fetch(ENDPOINT, { method: "POST", headers: { "api-subscription-key": key }, body: form, signal: req.signal });
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("[voice] couldn't reach Sarvam:", e);
    return fail("Voice service unreachable.", 502);
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[voice] Sarvam STT ${res.status}: ${detail.slice(0, 400)}`);
    return fail("Couldn't understand the audio.", res.status === 429 ? 429 : res.status === 402 ? 402 : 502);
  }
  const j = (await res.json().catch(() => ({}))) as { transcript?: string | null; language_code?: string | null; language_probability?: number | null };
  return Response.json({ text: (j.transcript ?? "").trim(), lang: j.language_code ?? null, confidence: j.language_probability ?? null });
}
