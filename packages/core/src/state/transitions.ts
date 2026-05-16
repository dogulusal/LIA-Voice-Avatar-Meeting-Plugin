import type { StateTransitionDef } from "./types";

export const TRANSITIONS: StateTransitionDef[] = [
  { from: "IDLE", signal: "TriggerMatched", to: "SPEAKING" },
  {
    from: "LISTENING",
    signal: "TriggerMatched",
    to: "SPEAKING",
    guard: (ctx) => !ctx.sessionTriggered,
  },
  // Thinking/NoteTaking now go through TTS first (LISTENING → SPEAKING → THINKING/NOTE_TAKING)
  { from: "LISTENING", signal: "TTSStarted", to: "SPEAKING" },
  { from: "SPEAKING", signal: "TTSEndedToThinking", to: "THINKING" },
  { from: "SPEAKING", signal: "TTSEndedToNoteTaking", to: "NOTE_TAKING" },
  { from: "SPEAKING", signal: "TTSEndedToIdle", to: "IDLE" },
  { from: "THINKING", signal: "TTSStarted", to: "SPEAKING" },
  { from: "NOTE_TAKING", signal: "TTSStarted", to: "SPEAKING" },
  { from: "THINKING", signal: "ThinkingTimeout", to: "LISTENING" },
  { from: "SPEAKING", signal: "TTSEnded", to: "LISTENING" },
  { from: "NOTE_TAKING", signal: "NoteTakingTimeout", to: "LISTENING" },
  { from: "IDLE", signal: "MicActivated", to: "LISTENING" },
  { from: "SPEAKING", signal: "BargeInDetected", to: "LISTENING" },
];
