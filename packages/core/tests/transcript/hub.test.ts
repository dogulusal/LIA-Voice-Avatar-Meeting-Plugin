import { describe, expect, it } from "vitest";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("TranscriptHub", () => {
  it("normalizes, stores event, and calls callback", () => {
    const store = new EventStore(new SystemClock());
    const received: any[] = [];
    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (s) => received.push(s));

    hub.ingest({ speaker: "Ali", text: "Merhaba!", segmentId: "1" });

    expect(store.byType("TranscriptReceived")).toHaveLength(1);
    expect(received[0].text).toBe("merhaba");
  });

  it("deduplicates repeated segmentId", () => {
    const store = new EventStore(new SystemClock());
    const hub = new TranscriptHub(new TranscriptNormalizer(), store, () => {});

    hub.ingest({ speaker: "A", text: "x", segmentId: "1" });
    hub.ingest({ speaker: "A", text: "x", segmentId: "1" });

    expect(store.byType("TranscriptReceived")).toHaveLength(1);
  });
});
