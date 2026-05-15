import { randomUUID } from "node:crypto";
import type { EventStore } from "../events/EventStore";
import type { Context, Signal, State } from "./types";
import { TRANSITIONS } from "./transitions";

export class StateOrchestrator {
  private ctx: Context = {
    currentState: "IDLE",
    lastTriggerTs: null,
    sessionTriggered: false,
    cooldownMs: 30_000,
  };

  constructor(private readonly store: EventStore) {}

  getState(): State {
    return this.ctx.currentState;
  }

  dispatch(signal: Signal): void {
    const transition = TRANSITIONS.find(
      (t) => t.from === this.ctx.currentState && t.signal === signal
    );

    if (!transition || (transition.guard && !transition.guard(this.ctx))) {
      this.store.appendWithTs({
        eventId: randomUUID(),
        correlationId: randomUUID(),
        type: "StateTransitionRejected",
        payload: {
          attempted: signal,
          currentState: this.ctx.currentState,
          reason: transition ? "guard failed" : "no matching transition",
        },
      } as any);
      return;
    }

    const from = this.ctx.currentState;
    this.ctx.currentState = transition.to;

    if (signal === "TriggerMatched") {
      this.ctx.sessionTriggered = true;
      this.ctx.lastTriggerTs = Date.now();
    }

    this.store.appendWithTs({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "StateTransitioned",
      payload: { from, to: transition.to, reason: signal },
    } as any);
  }
}
