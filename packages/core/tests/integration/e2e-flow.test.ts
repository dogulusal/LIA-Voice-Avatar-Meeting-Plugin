import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SystemClock } from "../../src/time/Clock";
import { EventStore } from "../../src/events/EventStore";
import { MockScenarioSource } from "../../src/transcript/MockScenarioSource";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { detectTrigger } from "../../src/trigger/TriggerDetector";
import { HeuristicEngine } from "../../src/heuristic/HeuristicEngine";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import { TTSService } from "../../src/tts/TTSService";
import { MockTTSAdapter } from "../../src/tts/MockTTSAdapter";
import { buildMeetingIntro } from "../../src/tts/MeetingIntroTemplate";
import { randomUUID } from "node:crypto";
import type { NoteTaken } from "../../src/events/domain-events";
import scenario from "../../../scenarios/01-happy-path.json";

describe("E2E Flow", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("full pipeline: trigger → tts → state transitions", async () => {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store, clock);
    const tts = new TTSService(new MockTTSAdapter());
    const heuristic = new HeuristicEngine();

    tts.on("start", () => sm.dispatch("TTSStarted"));
    tts.on("end", () => sm.dispatch("TTSEnded"));

    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
      const trigger = detectTrigger(seg.text);
      if (trigger.matched) {
        sm.dispatch("TriggerMatched");
        tts.speak(buildMeetingIntro(scenario.meetingTopic));
      }

      const signal = heuristic.analyze(seg);
      if (signal) {
        sm.dispatch(signal);
        if (signal === "NoteTakingDetected") {
          store.appendWithTs<NoteTaken>({
            eventId: randomUUID(),
            correlationId: randomUUID(),
            type: "NOTE_TAKEN",
            payload: { rawText: seg.text, sourceSegmentId: seg.segmentId },
          });
        }
      }
    });

    const source = new MockScenarioSource(clock, scenario.events);
    await source.start((seg) => hub.ingest(seg));
    await vi.advanceTimersByTimeAsync(30_000);

    const transitions = store.byType("StateTransitioned");
    expect(transitions.length).toBeGreaterThanOrEqual(2);
    expect(transitions[0].payload.to).toBe("SPEAKING");
    expect(store.byType("NOTE_TAKEN").length).toBeGreaterThanOrEqual(1);
  });
});
