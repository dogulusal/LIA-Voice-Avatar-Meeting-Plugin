import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("StateOrchestrator", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function createOrchestrator() {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store, clock);
    return { sm, store };
  }

  it("starts in IDLE", () => {
    const { sm } = createOrchestrator();
    expect(sm.getState()).toBe("IDLE");
  });

  it("transitions IDLE -> SPEAKING on TriggerMatched", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    expect(sm.getState()).toBe("SPEAKING");
  });

  it("rejects ThinkingDetected while SPEAKING and logs rejection", () => {
    const { sm, store } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("ThinkingDetected");
    expect(sm.getState()).toBe("SPEAKING");
    expect(store.byType("StateTransitionRejected")).toHaveLength(1);
  });

  it("transitions SPEAKING -> LISTENING on TTSEnded", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    expect(sm.getState()).toBe("LISTENING");
  });

  it("transitions LISTENING -> THINKING on ThinkingDetected", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    sm.dispatch("ThinkingDetected");
    expect(sm.getState()).toBe("THINKING");
  });

  it("auto-transitions THINKING -> LISTENING after 5000ms timeout", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    sm.dispatch("ThinkingDetected");
    expect(sm.getState()).toBe("THINKING");
    vi.advanceTimersByTime(5000);
    expect(sm.getState()).toBe("LISTENING");
  });

  it("auto-transitions NOTE_TAKING -> LISTENING after 3000ms timeout", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    sm.dispatch("NoteTakingDetected");
    expect(sm.getState()).toBe("NOTE_TAKING");
    vi.advanceTimersByTime(3000);
    expect(sm.getState()).toBe("LISTENING");
  });

  it("transitions IDLE -> LISTENING on MicActivated", () => {
    const { sm } = createOrchestrator();
    expect(sm.getState()).toBe("IDLE");
    sm.dispatch("MicActivated");
    expect(sm.getState()).toBe("LISTENING");
  });

  it("transitions SPEAKING -> LISTENING on BargeInDetected", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    expect(sm.getState()).toBe("SPEAKING");
    sm.dispatch("BargeInDetected");
    expect(sm.getState()).toBe("LISTENING");
  });
});
