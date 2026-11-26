"use client";

/* Voice-only shopping assistant. The mic in the search bar (components/Header.tsx) calls voiceControls (lib/voice-store.ts);
   this opens a small panel and runs a spoken conversation:
     listen   - record from the microphone until the shopper pauses
     hear     - send the recording to app/api/voice/listen (Sarvam detects the language and the words)
     think    - ask the assistant (app/api/assistant/route.ts)
     speak    - read the reply aloud in the detected language (app/api/voice/speak/route.ts), then listen again.
   No text is shown. Cart changes happen on the real cart; "go to checkout" opens /checkout. */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart.tsx";
import type { AssistantAction } from "@/lib/assistant/tools.ts";
import { voiceControls, voiceStore, type VoiceState } from "@/lib/voice-store.ts";

type ApiMessage = { role: "user" | "assistant"; content: unknown };

const HISTORY_KEY = "annamayi.voice.history.v1";
/** Said every time the shopper taps the mic. */
const GREETING = "Welcome to Annamayi. How can I help you?";
const MAX_HISTORY = 56;
/** How long the shopper can pause before we treat what they said as finished. */
const PAUSE_MS = 1500;
/** Sarvam takes at most 30 s per recording. */
const MAX_RECORDING_MS = 27_000;
/** With no speech, start a fresh recording now and then so it stays small. */
const IDLE_RESTART_MS = 20_000;

/** Languages we can answer in out loud (Sarvam voices). Detected languages outside this list keep the previous one. */
const LANG_NAMES: Record<string, string> = {
  "en-IN": "English", "hi-IN": "हिन्दी", "te-IN": "తెలుగు", "ta-IN": "தமிழ்", "kn-IN": "ಕನ್ನಡ", "ml-IN": "മലയാളം",
  "mr-IN": "मराठी", "bn-IN": "বাংলা", "gu-IN": "ગુજરાતી", "pa-IN": "ਪੰਜਾਬੀ", "od-IN": "ଓଡ଼ିଆ",
};

const loadHistory = (): ApiMessage[] => { try { const h = JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]"); return Array.isArray(h) ? h : []; } catch { return []; } };
const saveHistory = (h: ApiMessage[]) => { try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(h)); } catch {} };

/** The best installed browser voice for a language (used only when the natural voice is unavailable). */
function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const all = speechSynthesis.getVoices();
  const exact = all.filter((v) => norm(v.lang) === lang.toLowerCase());
  const pool = exact.length ? exact : all.filter((v) => norm(v.lang).startsWith(lang.slice(0, 2).toLowerCase()));
  return pool.find((v) => /natural|online|google/i.test(v.name)) ?? pool[0] ?? null;
}

/** Turn a written reply into something that sounds right when read aloud. */
function toSpeech(text: string, lang: string) {
  let s = text
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*(?:[-*•]|\d+\.)\s+/gm, "")
    .replace(/https?:\/\/\S+|\/(?:p|chef)\/[\w-]+/g, "")
    .replace(/\s*×\s*/g, " x ")
    .replace(/\s*\n+\s*/g, ". ");
  if (lang.startsWith("en")) s = s.replace(/₹\s?(\d[\d,]*\d|\d)/g, "$1 rupees");
  return s.replace(/\.\s*\./g, ".").trim();
}

const recordingType = () =>
  ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";

type Mic = { stream: MediaStream; ctx: AudioContext; analyser: AnalyserNode };

export default function VoiceAssistant() {
  const router = useRouter();
  const { lines, coupon, add, setQty, setCoupon } = useCart();
  const cartRef = useRef({ lines, coupon });
  cartRef.current = { lines, coupon };

  // What the shopper sees lives in lib/voice-store.ts (the pill in the search bar shows it).
  const voiceRef = useRef<VoiceState>("off");
  const langRef = useRef("en-IN");
  const setVoice = (s: VoiceState) => { voiceRef.current = s; voiceStore.set(s === "listening" ? { voice: s } : { voice: s, level: 0 }); };
  const setNote = (note: string) => voiceStore.set({ note });
  const setLang = (lang: string | null) => voiceStore.set({ lang });

  const history = useRef<ApiMessage[]>([]);
  const request = useRef<AbortController | null>(null);
  const mic = useRef<Mic | null>(null);
  const recording = useRef<{ stop: (kind: "answer" | "restart" | "cancel") => void } | null>(null);
  const speaking = useRef(0);          // sentences queued or playing
  const replyDone = useRef(true);      // the assistant's reply has fully arrived
  const turn = useRef(0);              // bumps on interrupt/end, so leftovers of an old reply are dropped
  const queue = useRef<Promise<void>>(Promise.resolve());
  const player = useRef<HTMLAudioElement | null>(null);
  const naturalVoice = useRef(true);   // Sarvam voice; off for the session if the server says it isn't set up
  const greetingAudio = useRef<Promise<Blob | null> | null>(null);

  useEffect(() => {
    history.current = loadHistory();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices(); // Chrome loads voices late
  }, []);

  /* ---------- talking to the assistant ---------- */

  function apply(a: AssistantAction) {
    if (a.type === "cart_set") {
      const inCart = cartRef.current.lines.some((l) => l.variantId === a.variantId);
      if (inCart) setQty(a.variantId, a.qty);
      else if (a.qty > 0) add(a.variantId, a.qty);
    } else if (a.type === "coupon") setCoupon(a.code);
    else if (a.type === "checkout") router.push("/checkout");
    // show_products: nothing to show in voice-only mode; the assistant names the products out loud.
  }

  /** Sends what the shopper said and streams the reply. Returns an error message to say, or null. */
  async function ask(text: string, onText: (delta: string) => void): Promise<string | null> {
    if (history.current.length >= MAX_HISTORY) history.current = []; // very long conversation: start fresh
    const sent: ApiMessage[] = [...history.current, { role: "user", content: `[voice] ${text}` }];
    const ctrl = new AbortController();
    request.current = ctrl;
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: sent,
          cart: { items: cartRef.current.lines.map((l) => ({ variantId: l.variantId, qty: l.qty })), coupon: cartRef.current.coupon },
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        return j.error || "Sorry, something went wrong. Please try again.";
      }
      history.current = sent; // keep the question even if the reply fails part-way
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "", failed: string | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.t === "text") onText(ev.v);
          else if (ev.t === "action") apply(ev.a);
          else if (ev.t === "history") history.current = [...sent, ...ev.messages];
          else if (ev.t === "error") failed = ev.v;
        }
      }
      saveHistory(history.current);
      return failed;
    } catch {
      return ctrl.signal.aborted ? null : "I couldn't reach the shop. Please check your internet connection.";
    } finally {
      if (request.current === ctrl) request.current = null;
    }
  }

  /* ---------- speaking ---------- */

  function browserSay(line: string, l: string) {
    return new Promise<void>((done) => {
      const u = new SpeechSynthesisUtterance(line);
      u.lang = l;
      const v = pickVoice(l);
      if (v) u.voice = v;
      u.onend = u.onerror = () => done();
      speechSynthesis.speak(u);
    });
  }

  function playAudio(blob: Blob) {
    return new Promise<void>((done) => {
      const url = URL.createObjectURL(blob);
      const a = new Audio(url);
      player.current = a;
      const end = () => { URL.revokeObjectURL(url); if (player.current === a) player.current = null; done(); };
      a.onended = end; a.onerror = end; a.onpause = end;
      a.play().catch(end);
    });
  }

  function stopAudio() {
    player.current?.pause();
    player.current = null;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  function afterSpeech() {
    if (voiceRef.current === "off" || speaking.current > 0) return;
    if (replyDone.current) listen(); else setVoice("thinking");
  }

  /** Natural (Sarvam) audio for one line, or null to use the browser's voice. */
  function speechAudio(line: string, l: string): Promise<Blob | null> {
    if (!naturalVoice.current) return Promise.resolve(null);
    return fetch("/api/voice/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: line, lang: l }) })
      .then((r) => { if (r.status === 503) naturalVoice.current = false; return r.ok ? r.blob() : null; })
      .catch(() => null);
  }

  /** Speak one sentence. Its audio is fetched right away (so the next one is ready), but sentences play in order. */
  function say(text: string, opts: { lang?: string; audio?: Promise<Blob | null> } = {}) {
    const l = opts.lang ?? langRef.current;
    const line = toSpeech(text, l);
    if (!line || voiceRef.current === "off") return;
    const id = turn.current;
    speaking.current++;
    setVoice("speaking");
    const audio = opts.audio ?? speechAudio(line, l);
    queue.current = queue.current.then(async () => {
      if (id !== turn.current || voiceRef.current === "off") return;
      const blob = await audio;
      if (id !== turn.current || (voiceRef.current as VoiceState) === "off") return;
      if (blob && blob.size > 0) await playAudio(blob); else await browserSay(line, l);
    }).finally(() => {
      if (id !== turn.current) return; // interrupted: a newer turn owns the counters
      speaking.current = Math.max(speaking.current - 1, 0);
      afterSpeech();
    });
  }

  async function talk(text: string) {
    setVoice("thinking");
    replyDone.current = false;
    const id = ++turn.current;
    let pending = "";
    // Speak each finished sentence as soon as it arrives, instead of waiting for the whole reply.
    // One sentence per clip, so the first one is short and starts playing sooner.
    const flush = (all: boolean) => {
      const parts = pending.split(/(?<=[.!?।])\s+|\n+/);
      pending = all ? "" : parts.pop() ?? "";
      for (const p of parts) if (p.trim()) say(p);
    };
    const err = await ask(text, (d) => { if (id !== turn.current) return; pending += d; flush(false); });
    if (id !== turn.current || voiceRef.current === "off") return;
    if (err) pending = err;
    flush(true);
    replyDone.current = true;
    afterSpeech();
  }

  /* ---------- listening ---------- */

  /** Sends one recording to Sarvam; it returns the words and the language it heard. */
  async function hear(blob: Blob) {
    const id = turn.current;
    setVoice("thinking");
    let text = "", heardLang: string | null = null;
    try {
      const res = await fetch("/api/voice/listen", { method: "POST", headers: { "Content-Type": blob.type.split(";")[0] || "audio/webm" }, body: blob });
      if (res.status === 503) { endVoice(); setNote("Voice recognition isn't set up on this site yet."); return; }
      if (res.ok) ({ text, lang: heardLang } = await res.json());
      else if (res.status === 413) { text = ""; setNote("That was a long one. Please say it in shorter parts."); }
    } catch { /* network blip: just listen again */ }
    if (id !== turn.current || voiceRef.current === "off") return;
    if (!text) { listen(); return; }
    setNote("");
    if (heardLang && LANG_NAMES[heardLang]) { langRef.current = heardLang; setLang(heardLang); }
    talk(text);
  }

  /** Records until the shopper has spoken and then paused. Uses the microphone level to tell speech from silence. */
  function listen() {
    const m = mic.current;
    if (!m || voiceRef.current === "off" || recording.current) return;
    const type = recordingType();
    const rec = new MediaRecorder(m.stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

    const samples = new Float32Array(m.analyser.fftSize);
    const started = performance.now();
    let spoke = false, lastSound = started, noise = 0.01, kind: "answer" | "restart" | "cancel" = "cancel";

    const stop = (k: typeof kind) => {
      if (recording.current?.stop !== stop) return;
      recording.current = null;
      clearInterval(timer);
      kind = k;
      if (rec.state !== "inactive") rec.stop(); else rec.onstop?.(new Event("stop"));
    };
    rec.onstop = () => {
      if (kind === "cancel" || voiceRef.current === "off") return;
      if (kind === "restart" || !spoke) { listen(); return; }
      hear(new Blob(chunks, { type: rec.mimeType || type || "audio/webm" }));
    };
    const timer = window.setInterval(() => {
      m.analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const s of samples) sum += s * s;
      const level = Math.sqrt(sum / samples.length);
      voiceStore.set({ level: Math.round(Math.min(1, level * 8) * 20) / 20 }); // drives the sound bars
      const now = performance.now();
      const threshold = Math.max(0.012, noise * 2.5);
      if (level > threshold) { spoke = true; lastSound = now; }
      else if (!spoke) noise = noise * 0.95 + level * 0.05; // learn the room's background noise
      if (spoke && now - lastSound > PAUSE_MS) stop("answer");
      else if (spoke && now - started > MAX_RECORDING_MS) stop("answer");
      else if (!spoke && now - started > IDLE_RESTART_MS) stop("restart");
    }, 50);

    recording.current = { stop };
    setVoice("listening");
    rec.start(250);
  }

  async function openMic(): Promise<boolean> {
    if (mic.current) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      mic.current = { stream, ctx, analyser };
      return true;
    } catch (e) {
      const name = (e as Error).name;
      setNote(name === "NotAllowedError" || name === "SecurityError"
        ? "Microphone is blocked. Allow it from the icon at the left of the address bar, then tap the mic again."
        : name === "NotFoundError" ? "No microphone found." : "Couldn't start the microphone.");
      return false;
    }
  }

  function closeMic() {
    const m = mic.current;
    mic.current = null;
    if (!m) return;
    m.stream.getTracks().forEach((t) => t.stop());
    m.ctx.close().catch(() => {});
  }

  /* ---------- controls ---------- */

  async function startVoice() {
    if (voiceRef.current !== "off") return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setNote("Voice isn't supported in this browser."); return; }
    setNote("");
    setVoice("thinking");
    // Start fetching the greeting now, while the browser asks for the microphone. Kept for the next tap.
    const greeting = (greetingAudio.current ??= speechAudio(GREETING, "en-IN").then((b) => { if (!b) greetingAudio.current = null; return b; }));
    if (!(await openMic())) { setVoice("off"); return; }
    if (voiceRef.current === "off") { closeMic(); return; } // ended while the permission prompt was open
    replyDone.current = true;
    say(GREETING, { lang: "en-IN", audio: greeting }); // listening starts when the greeting ends
  }

  function endVoice() {
    turn.current++;
    setVoice("off");
    recording.current?.stop("cancel");
    recording.current = null;
    request.current?.abort();
    speaking.current = 0;
    stopAudio();
    closeMic();
  }

  /** Tap the circle: while listening, answer now; while speaking or thinking, stop and listen. */
  function orbTap() {
    if (voiceRef.current === "listening") recording.current?.stop("answer");
    else if (voiceRef.current === "speaking" || voiceRef.current === "thinking") {
      turn.current++;
      request.current?.abort();
      replyDone.current = true;
      speaking.current = 0;
      stopAudio();
      listen();
    }
  }

  // The pill in the search bar (components/Header.tsx) drives the conversation through these controls.
  const controls = useRef({ toggle: () => {}, tap: () => {}, end: () => {} });
  controls.current = {
    toggle: () => (voiceRef.current === "off" ? void startVoice() : endVoice()),
    tap: orbTap,
    end: () => { endVoice(); setNote(""); },
  };
  useEffect(() => {
    voiceControls.toggle = () => controls.current.toggle();
    voiceControls.tap = () => controls.current.tap();
    voiceControls.end = () => controls.current.end();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && voiceRef.current !== "off") controls.current.end(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); endVoice(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
