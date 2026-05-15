import type { TranscriptSource } from "./TranscriptSource";
import { MockScenarioSource } from "./MockScenarioSource";
import { LiaSdkTranscriptSource } from "./adapters/LiaSdkTranscriptSource";
import type { ScenarioEvent } from "@lia/scenarios/types";
import type { Clock } from "../time/Clock";

export function createTranscriptSource(clock: Clock, events: ScenarioEvent[]): TranscriptSource {
  const source = process.env.TRANSCRIPT_SOURCE ?? "mock-scenario";
  return source === "lia-sdk"
    ? new LiaSdkTranscriptSource()
    : new MockScenarioSource(clock, events);
}
