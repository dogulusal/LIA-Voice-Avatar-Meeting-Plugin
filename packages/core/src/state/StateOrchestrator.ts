import { randomUUID } from "node:crypto";
import type { EventStore } from "../events/EventStore";
import type { Clock } from "../time/Clock";
import type { Context, Signal, State } from "./types";
import { TRANSITIONS } from "./transitions";

const THINKING_TIMEOUT_MS = 15_000;
const NOTE_TAKING_TIMEOUT_MS = 15_000;

export class StateOrchestrator {
  private ctx: Context = {
    currentState: "IDLE",
    lastTriggerTs: null,
    sessionTriggered: false,
    cooldownMs: 30_000,
  };
  private timeoutId: ReturnType<typeof globalThis.setTimeout> | null = null;

  constructor(
    private readonly store: EventStore,
    private readonly clock: Clock = { now: Date.now, setTimeout: globalThis.setTimeout.bind(globalThis), clearTimeout: globalThis.clearTimeout.bind(globalThis) },
  ) {}

  getState(): State {
    return this.ctx.currentState;
  }

  reset(): void {
    this.clearStateTimeout();
    const from = this.ctx.currentState;
    this.ctx = {
      currentState: "IDLE",
      lastTriggerTs: null,
      sessionTriggered: false,
      cooldownMs: 30_000,
    };

    this.store.appendWithTs<import("../events/domain-events").StateTransitioned>({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "StateTransitioned",
      payload: { from, to: "IDLE", reason: "Reset" },
    });
  }

  dispatch(signal: Signal): void {
    const transition = TRANSITIONS.find(
      (t) => t.from === this.ctx.currentState && t.signal === signal
    );

    if (!transition || (transition.guard && !transition.guard(this.ctx))) {
      this.store.appendWithTs<import("../events/domain-events").StateTransitionRejected>({
        eventId: randomUUID(),
        correlationId: randomUUID(),
        type: "StateTransitionRejected",
        payload: {
          attempted: signal,
          currentState: this.ctx.currentState,
          reason: transition ? "guard failed" : "no matching transition",
        },
      });
      return;
    }

    this.clearStateTimeout();

    const from = this.ctx.currentState;
    this.ctx.currentState = transition.to;

    if (signal === "TriggerMatched") {
      this.ctx.sessionTriggered = true;
      this.ctx.lastTriggerTs = this.clock.now();
    }

    this.store.appendWithTs<import("../events/domain-events").StateTransitioned>({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "StateTransitioned",
      payload: { from, to: transition.to, reason: signal },
    });

    this.scheduleStateTimeout();
  }

  private scheduleStateTimeout(): void {
    if (this.ctx.currentState === "THINKING") {
      this.timeoutId = this.clock.setTimeout(() => this.dispatch("ThinkingTimeout"), THINKING_TIMEOUT_MS);
    } else if (this.ctx.currentState === "NOTE_TAKING") {
      this.timeoutId = this.clock.setTimeout(() => this.dispatch("NoteTakingTimeout"), NOTE_TAKING_TIMEOUT_MS);
    }
  }

  private clearStateTimeout(): void {
    if (this.timeoutId !== null) {
      this.clock.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
