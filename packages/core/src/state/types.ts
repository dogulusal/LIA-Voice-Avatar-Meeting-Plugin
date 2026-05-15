export type State = "IDLE" | "LISTENING" | "THINKING" | "SPEAKING" | "NOTE_TAKING";

export type Signal =
  | "TriggerMatched"
  | "TTSStarted"
  | "TTSEnded"
  | "ThinkingDetected"
  | "NoteTakingDetected"
  | "ThinkingTimeout"
  | "NoteTakingTimeout";

export type Context = {
  currentState: State;
  lastTriggerTs: number | null;
  sessionTriggered: boolean;
  cooldownMs: number;
};

export type StateTransitionDef = {
  from: State;
  signal: Signal;
  to: State;
  guard?: (ctx: Context) => boolean;
};
