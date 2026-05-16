export type State = "IDLE" | "LISTENING" | "THINKING" | "SPEAKING" | "NOTE_TAKING";

export type Signal =
  | "TriggerMatched"
  | "TTSStarted"
  | "TTSEnded"
  | "TTSEndedToThinking"
  | "TTSEndedToNoteTaking"
  | "TTSEndedToIdle"
  | "ThinkingDetected"
  | "NoteTakingDetected"
  | "MeetingEndDetected"
  | "ThinkingTimeout"
  | "NoteTakingTimeout"
  | "MicActivated"
  | "BargeInDetected";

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
