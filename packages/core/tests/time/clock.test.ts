import { describe, expect, it, vi } from "vitest";
import { SystemClock } from "../../src/time/Clock";

describe("SystemClock", () => {
  it("returns deterministic time with fake timers", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const clock = new SystemClock();
    expect(clock.now()).toBe(new Date("2026-01-01T00:00:00Z").getTime());
    vi.useRealTimers();
  });

  it("supports deterministic timeout advancing", () => {
    vi.useFakeTimers();
    const clock = new SystemClock();
    let fired = false;
    clock.setTimeout(() => { fired = true; }, 1000);
    vi.advanceTimersByTime(999);
    expect(fired).toBe(false);
    vi.advanceTimersByTime(1);
    expect(fired).toBe(true);
    vi.useRealTimers();
  });
});
