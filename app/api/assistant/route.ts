/* Shopping assistant chat. Streams newline-delimited JSON events back to components/VoiceAssistant.tsx:
     {"t":"text","v":"..."}            a piece of the reply
     {"t":"action","a":{...}}          a cart change / product cards / checkout button for the widget to apply
     {"t":"history","messages":[...]}  the turn's messages, which the widget sends back with the next question
     {"t":"error","v":"..."}           something went wrong (shown to the shopper)
   The conversation lives in the shopper's browser; every tool result is recomputed here from the database. */

import Anthropic from "@anthropic-ai/sdk";
import { liveProducts } from "@/lib/catalog.ts";
import { currentUser } from "@/lib/auth/session.ts";
import { makeToolbox, SYSTEM_PROMPT, toolDefinitions, type CartState } from "@/lib/assistant/tools.ts";
import { lookupOrders } from "@/lib/assistant/orders.ts";

export const dynamic = "force-dynamic";

type Msg = Anthropic.Beta.BetaMessageParam;

const MODEL = process.env.ASSISTANT_MODEL || "claude-opus-5-5";
// Chat answers are short and mostly lookups, so low effort keeps replies fast and cheap. Raise to "medium" if answers feel thin.
const EFFORT = (process.env.ASSISTANT_EFFORT || "low") as "low" | "medium" | "high";
// Models that accept server-side refusal fallbacks ("default" routes a declined request to a suitable model).
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-fable-5-2", "claude-fable-5-1", "claude-sonnet-5-5"]);
const BETAS = ["thinking-binding-controls-2026-08-01", ...(FALLBACK_MODELS.has(MODEL) ? ["server-side-fallback-2026-07-01"] : [])];
// Thinking blocks in a saved chat are tied to the exact system prompt and tools they were made with. When the prompt
// is edited (or a fallback model answered), drop those old blocks instead of failing the shopper's whole chat.
const THINKING = { type: "adaptive", block_binding: { prefix_mismatch_behavior: "drop_block" } } as const;

const MAX_TOOL_ROUNDS = 8;
const MAX_HISTORY = 60;             // messages; the widget offers "new chat" beyond this
const MAX_BODY_BYTES = 400_000;
const MAX_USER_CHARS = 1500;

// Simple per-IP limit so the endpoint can't be used to run up the API bill. Per server process.
const RATE = { windowMs: 10 * 60_000, max: Number(process.env.ASSISTANT_RATE_LIMIT) || 30 };
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE.windowMs)) hits.delete(k);
  return recent.length > RATE.max;
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

const bad = (error: string, status = 400) => Response.json({ error }, { status });

function readCart(v: unknown): CartState {
  const c = (v && typeof v === "object" ? v : {}) as { items?: unknown; coupon?: unknown };
  const items = Array.isArray(c.items)
    ? c.items.slice(0, 100).flatMap((i) => {
        const id = String((i as { variantId?: unknown })?.variantId ?? ""), qty = Math.floor(Number((i as { qty?: unknown })?.qty));
        return id && qty > 0 ? [{ variantId: id, qty: Math.min(qty, 20) }] : [];
      })
    : [];
  return { items, coupon: typeof c.coupon === "string" ? c.coupon.slice(0, 30) : "" };
}

/** Earlier turns come back from the browser; keep only user/assistant turns and make sure the new one is a plain question. */
function readMessages(v: unknown): Msg[] | string {
  if (!Array.isArray(v) || !v.length) return "No message.";
  if (v.length > MAX_HISTORY) return "This chat is long. Start a new chat to keep going.";
  const msgs = v.filter((m): m is Msg => !!m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && (typeof m.content === "string" || Array.isArray(m.content)));
  if (msgs.length !== v.length) return "Bad message.";
  const last = msgs[msgs.length - 1];
  if (last.role !== "user" || typeof last.content !== "string" || !last.content.trim()) return "Bad message.";
  if (last.content.length > MAX_USER_CHARS) return `Please keep messages under ${MAX_USER_CHARS} characters.`;
  if (msgs[0].role !== "user") return "Bad message.";
  return msgs;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.error("[assistant] ANTHROPIC_API_KEY is not set (see .env.example).");
    return bad("The assistant isn't set up yet.", 503);
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return bad("You're sending messages quickly. Please wait a few minutes and try again.", 429);

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return bad("This chat is long. Start a new chat to keep going.", 413);
  let body: { messages?: unknown; cart?: unknown };
  try { body = JSON.parse(raw); } catch { return bad("Bad request."); }
  const history = readMessages(body.messages);
  if (typeof history === "string") return bad(history);

  const [catalog, user] = await Promise.all([liveProducts(), currentUser().catch(() => null)]);
  const customerId = user?.role === "customer" ? user.id : null;
  // Spoken conversations (the search-bar mic) only search products and add them to the cart.
  const lastQuestion = history[history.length - 1].content;
  const voice = typeof lastQuestion === "string" && lastQuestion.startsWith("[voice]");
  const tools = makeToolbox(catalog, readCart(body.cart), { lookupOrders, customerId, voice });

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: unknown) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      const messages: Msg[] = [...history];
      const added: Msg[] = [];
      const push = (m: Msg) => { messages.push(m); added.push(m); };
      let sentActions = 0;
      let sentText = false;
      const flushActions = () => { while (sentActions < tools.actions.length) send({ t: "action", a: tools.actions[sentActions++] }); };

      try {
        for (let round = 0; ; round++) {
          const s = anthropic().beta.messages.stream({
            model: MODEL,
            max_tokens: 16000,
            system: SYSTEM_PROMPT,
            tools: toolDefinitions,
            messages,
            output_config: { effort: EFFORT },
            thinking: THINKING,
            betas: BETAS,
            cache_control: { type: "ephemeral" }, // caches tools + system + history across turns
            ...(FALLBACK_MODELS.has(MODEL) ? { fallbacks: "default" as const } : {}),
            ...(customerId ? { metadata: { user_id: `customer-${customerId}` } } : {}),
          }, { signal: req.signal });
          let first = true;
          let held = "";
          s.on("text", (delta) => {
            // Spoken replies: hold the text until we know this round is the answer, not a step before a lookup,
            // so the shopper never hears half-finished notes.
            if (voice) { held += delta; return; }
            // Separate what Claude says before and after a round of tool calls.
            if (first && sentText) send({ t: "text", v: "\n\n" });
            first = false;
            sentText = true;
            send({ t: "text", v: delta });
          });
          const msg = await s.finalMessage();
          const isAnswer = msg.stop_reason !== "tool_use" || !msg.content.some((b) => b.type === "tool_use");
          if (voice && isAnswer && held) send({ t: "text", v: held });

          if (msg.stop_reason === "refusal") {
            send({ t: "text", v: "\n\nSorry, I can't help with that one. I can help you find food, build your cart or track an order." });
            break;
          }
          if (msg.stop_reason === "pause_turn") { push({ role: "assistant", content: msg.content }); continue; }

          const calls = msg.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
          if (!calls.length || msg.stop_reason !== "tool_use") {
            push({ role: "assistant", content: msg.content });
            if (msg.stop_reason === "max_tokens") send({ t: "text", v: "…" });
            break;
          }
          push({ role: "assistant", content: msg.content });

          // All results go back together in one user message.
          const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
          for (const c of calls) {
            const r = await tools.run(c.name, c.input);
            results.push({ type: "tool_result", tool_use_id: c.id, content: r.content, ...(r.isError ? { is_error: true } : {}) });
          }
          flushActions();
          if (round + 1 >= MAX_TOOL_ROUNDS) {
            // Answer the open tool calls, then ask for a final reply with no further tools.
            push({ role: "user", content: [...results, { type: "text", text: "Please answer the shopper now with what you have." }] });
            const last = await anthropic().beta.messages.stream({
              model: MODEL, max_tokens: 4000, system: SYSTEM_PROMPT, tools: toolDefinitions, tool_choice: { type: "none" },
              messages, output_config: { effort: EFFORT }, thinking: THINKING, betas: BETAS,
            }, { signal: req.signal }).on("text", (d) => send({ t: "text", v: d })).finalMessage();
            push({ role: "assistant", content: last.content });
            break;
          }
          push({ role: "user", content: results });
        }
        flushActions();
        send({ t: "history", messages: added });
      } catch (e) {
        if (req.signal.aborted) { controller.close(); return; }
        console.error("[assistant]", e);
        const msg =
          e instanceof Anthropic.RateLimitError ? "Lots of shoppers are chatting right now. Please try again in a minute."
          : e instanceof Anthropic.AuthenticationError ? "The assistant isn't set up correctly. Please try again later."
          : e instanceof Anthropic.APIConnectionError || (e instanceof Anthropic.APIError && (e.status ?? 0) >= 500) ? "The assistant is having trouble. Please try again shortly."
          : "Something went wrong. Please try again.";
        flushActions();
        send({ t: "error", v: msg });
      }
      controller.close();
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
