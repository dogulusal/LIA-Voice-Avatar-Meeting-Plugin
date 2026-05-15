import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SystemClock } from "../../src/time/Clock";
import { EventStore } from "../../src/events/EventStore";
import { MockScenarioSource } from "../../src/transcript/MockScenarioSource";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { detectTrigger } from "../../src/trigger/TriggerDetector";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import scenario from "../../../scenarios/01-happy-path.json";

describe("Timeline Snapshot", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("01-happy-path produces stable event type sequence", async () => {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store, clock);

    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
      const trigger = detectTrigger(seg.text);
      if (trigger.matched) sm.dispatch("TriggerMatched");
    });

    const source = new MockScenarioSource(clock, scenario.events);
    await source.start((seg) => hub.ingest(seg));
    await vi.advanceTimersByTimeAsync(30_000);

    const timeline = store.all().map((e) => e.type);
    expect(timeline).toMatchSnapshot();
  });
});
