import { describe, expect, it } from "vitest";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("StateOrchestrator", () => {
  function createOrchestrator() {
    const store = new EventStore(new SystemClock());
    const sm = new StateOrchestrator(store);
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
});
