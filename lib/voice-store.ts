/* Shared state for the voice assistant: components/VoiceAssistant.tsx runs the conversation and writes here;
   the voice pill in the search bar (components/Header.tsx) reads it and calls the controls. */

import { useSyncExternalStore } from "react";

export type VoiceState = "off" | "listening" | "thinking" | "speaking";
export type VoiceUI = {
  voice: VoiceState;
  /** Error or tip to show (mic blocked, too long…). */
  note: string;
  /** Detected language code, e.g. "te-IN". */
  lang: string | null;
  /** Microphone loudness 0-1 while listening, for the sound bars. */
  level: number;
};

const OFF: VoiceUI = { voice: "off", note: "", lang: null, level: 0 };
let state = OFF;
const subscribers = new Set<() => void>();

export const voiceStore = {
  get: () => state,
  set(patch: Partial<VoiceUI>) {
    const next = { ...state, ...patch };
    if (Object.keys(patch).every((k) => next[k as keyof VoiceUI] === state[k as keyof VoiceUI])) return;
    state = next;
    subscribers.forEach((f) => f());
  },
  subscribe(f: () => void) { subscribers.add(f); return () => { subscribers.delete(f); }; },
};

/** Set by VoiceAssistant when it mounts. */
export const voiceControls = {
  /** Start, or end if already talking (the search-bar mic). */
  toggle: () => {},
  /** While listening: answer now. While speaking/thinking: stop and listen. */
  tap: () => {},
  end: () => {},
};

export const useVoiceUI = () => useSyncExternalStore(voiceStore.subscribe, voiceStore.get, () => OFF);
