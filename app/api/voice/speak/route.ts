/* Natural voice for the shopping assistant: turns one sentence into speech with Sarvam AI (Bulbul) and
   streams MP3 back to components/VoiceAssistant.tsx. The Sarvam key stays on the server.
   Without SARVAM_API_KEY this returns 503 and the widget uses the browser's built-in voice instead. */

export const dynamic = "force-dynamic";

const ENDPOINT = "https://api.sarvam.ai/text-to-speech/stream";
const MODEL = "bulbul:v4-flash";

// One voice per language (bulbul:v4-flash personas). Change these to try other voices from Sarvam's voice list.
const SPEAKERS: Record<string, string> = {
  "en-IN": "simran_en_customer",
  "hi-IN": "ritu_hi_customer",
  "te-IN": "kavitha_te_conversation",
  "ta-IN": "gokul_ta_narration",
  "kn-IN": "chaitra_kn_conversation",
  "ml-IN": "simran_en_customer", // Sarvam: any persona speaks Malayalam
  "mr-IN": "ishita_mr_conversational",
  "bn-IN": "roopa_bn_conversational",
  "gu-IN": "pooja_gu_customer",
  "pa-IN": "anand_pa_conversation",
  "od-IN": "simran_en_customer", // Sarvam: any persona speaks Odia
};

const MAX_CHARS = 1000;

// Per-IP limit so the endpoint can't be used to spend Sarvam credits. Per server process.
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

export async function POST(req: Request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return fail("Natural voice isn't set up.", 503);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return fail("Too many requests.", 429);

  let body: { text?: unknown; lang?: unknown };
  try { body = await req.json(); } catch { return fail("Bad request.", 400); }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const lang = typeof body.lang === "string" ? body.lang : "";
  if (!text || text.length > MAX_CHARS || !SPEAKERS[lang]) return fail("Bad request.", 400);

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "api-subscription-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        language_code: lang,
        model: MODEL,
        speaker: SPEAKERS[lang],
        output_audio_codec: "mp3",
        output_audio_bitrate: "64k",
        enable_preprocessing: true, // reads numbers and prices naturally
      }),
      signal: req.signal,
    });
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("[voice] couldn't reach Sarvam:", e);
    return fail("Voice service unreachable.", 502);
  }

  if (!res.ok || !res.body) {
    // Errors come back as JSON; log them (never the key) so a wrong speaker or empty balance is easy to spot.
    const detail = await res.text().catch(() => "");
    console.error(`[voice] Sarvam ${res.status}: ${detail.slice(0, 400)}`);
    return fail("Voice failed.", res.status === 429 ? 429 : res.status === 402 ? 402 : 502);
  }
  return new Response(res.body, { headers: { "Content-Type": res.headers.get("content-type") || "audio/mpeg", "Cache-Control": "no-store" } });
}
