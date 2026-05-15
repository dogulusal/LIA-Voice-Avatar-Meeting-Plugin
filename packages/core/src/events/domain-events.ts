export type BaseEvent = {
  eventId: string;
  correlationId: string;
  causationId?: string;
  ts: number;
};

export type TranscriptReceived = BaseEvent & {
  type: "TranscriptReceived";
  payload: { speaker: string; text: string; segmentId: string };
};

export type TriggerMatched = BaseEvent & {
  type: "TriggerMatched";
  payload: {
    phrase: string;
    matchedText: string;
    confidence: number;
    strategy: "exact" | "fuzzy";
  };
};

export type StateTransitioned = BaseEvent & {
  type: "StateTransitioned";
  payload: { from: string; to: string; reason: string };
};

export type StateTransitionRejected = BaseEvent & {
  type: "StateTransitionRejected";
  payload: { attempted: string; currentState: string; reason: string };
};

export type TTSStarted = BaseEvent & {
  type: "TTSStarted";
  payload: { text: string; requestId: string };
};

export type TTSEnded = BaseEvent & {
  type: "TTSEnded";
  payload: { requestId: string; durationMs: number };
};

export type NoteTaken = BaseEvent & {
  type: "NOTE_TAKEN";
  payload: { rawText: string; sourceSegmentId: string };
};

export type WSDisconnected = BaseEvent & {
  type: "WSDisconnected";
  payload: { clientId: string; reason: string };
};

export type DomainEvent =
  | TranscriptReceived
  | TriggerMatched
  | StateTransitioned
  | StateTransitionRejected
  | TTSStarted
  | TTSEnded
  | NoteTaken
  | WSDisconnected;
