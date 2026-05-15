import type { StateTransitionDef } from "./types";

export const TRANSITIONS: StateTransitionDef[] = [
  { from: "IDLE", signal: "TriggerMatched", to: "SPEAKING" },
  {
    from: "LISTENING",
    signal: "TriggerMatched",
    to: "SPEAKING",
    guard: (ctx) => !ctx.sessionTriggered,
  },
  { from: "LISTENING", signal: "ThinkingDetected", to: "THINKING" },
  { from: "LISTENING", signal: "NoteTakingDetected", to: "NOTE_TAKING" },
  { from: "THINKING", signal: "TTSStarted", to: "SPEAKING" },
  { from: "THINKING", signal: "ThinkingTimeout", to: "LISTENING" },
  { from: "SPEAKING", signal: "TTSEnded", to: "LISTENING" },
  { from: "NOTE_TAKING", signal: "NoteTakingTimeout", to: "LISTENING" },
];
