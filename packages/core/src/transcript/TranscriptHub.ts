import { randomUUID } from "node:crypto";
import type { EventStore } from "../events/EventStore";
import type { TranscriptReceived } from "../events/domain-events";
import type { TranscriptSegment } from "./TranscriptSource";
import type { TranscriptNormalizer } from "./TranscriptNormalizer";

export class TranscriptHub {
  constructor(
    private readonly normalizer: TranscriptNormalizer,
    private readonly store: EventStore,
    private readonly onNormalized: (segment: TranscriptSegment) => void
  ) {}

  ingest(segment: TranscriptSegment): void {
    const normalized = this.normalizer.normalize(segment);
    if (!normalized) return;

    this.store.appendWithTs<TranscriptReceived>({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "TranscriptReceived",
      payload: normalized,
    });

    this.onNormalized(normalized);
  }
}
