import { describe, expect, it } from "vitest";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("EventStore", () => {
  it("appends, filters, serializes, and restores events", () => {
    const store = new EventStore(new SystemClock());
    store.append({
      eventId: "e1", correlationId: "c1", ts: 1,
      type: "TranscriptReceived",
      payload: { speaker: "ali", text: "merhaba", segmentId: "s1" },
    });
    store.append({
      eventId: "e2", correlationId: "c1", causationId: "e1", ts: 2,
      type: "TriggerMatched",
      payload: { phrase: "merhaba", matchedText: "merhaba", confidence: 1, strategy: "exact" },
    });

    const json = store.toJSON();
    const clone = new EventStore(new SystemClock());
    clone.load(JSON.parse(json));

    expect(store.all()).toHaveLength(2);
    expect(store.byType("TriggerMatched")).toHaveLength(1);
    expect(clone.all()[0].eventId).toBe("e1");
  });
});
