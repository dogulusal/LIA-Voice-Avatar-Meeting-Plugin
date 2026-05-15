import { describe, expect, it, vi } from "vitest";
import { TTSService } from "../../src/tts/TTSService";
import { MockTTSAdapter } from "../../src/tts/MockTTSAdapter";

describe("TTSService", () => {
  it("emits start and end events", async () => {
    vi.useFakeTimers();
    const tts = new TTSService(new MockTTSAdapter());
    const events: string[] = [];
    tts.on("start", () => events.push("start"));
    tts.on("end", () => events.push("end"));

    const promise = tts.speak("Merhaba");
    await vi.runAllTimersAsync();
    await promise;

    expect(events).toEqual(["start", "end"]);
    vi.useRealTimers();
  });

  it("drops new speak while already speaking", async () => {
    vi.useFakeTimers();
    const tts = new TTSService(new MockTTSAdapter());
    let startCount = 0;
    tts.on("start", () => startCount++);

    const p1 = tts.speak("First");
    const p2 = tts.speak("Second");
    await vi.runAllTimersAsync();
    await p1;
    await p2;

    expect(startCount).toBe(1);
    vi.useRealTimers();
  });
});
