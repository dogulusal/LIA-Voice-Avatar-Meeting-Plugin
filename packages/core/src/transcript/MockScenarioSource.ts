import type { Clock } from "../time/Clock";
import type { TranscriptSegment, TranscriptSource } from "./TranscriptSource";
import type { ScenarioEvent } from "@lia/scenarios/types";

export class MockScenarioSource implements TranscriptSource {
  private timers: ReturnType<typeof globalThis.setTimeout>[] = [];

  constructor(
    private readonly clock: Clock,
    private readonly events: ScenarioEvent[]
  ) {}

  async start(onSegment: (s: TranscriptSegment) => void): Promise<void> {
    for (const event of this.events) {
      const id = this.clock.setTimeout(() => onSegment(event.payload), event.t);
      this.timers.push(id);
    }
  }

  async stop(): Promise<void> {
    this.timers.forEach((t) => this.clock.clearTimeout(t));
    this.timers = [];
  }
}
