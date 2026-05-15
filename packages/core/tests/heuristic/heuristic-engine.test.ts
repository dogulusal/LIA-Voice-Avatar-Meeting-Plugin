import { describe, expect, it } from "vitest";
import { HeuristicEngine } from "../../src/heuristic/HeuristicEngine";

describe("HeuristicEngine", () => {
  it("detects THINKING when LIA is addressed with a question", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ali", text: "lia bu konuda ne düşünüyorsun", segmentId: "1" });
    expect(signal).toBe("ThinkingDetected");
  });

  it("detects NOTE_TAKING on decision keywords", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ayse", text: "tamam kararlaştırdık bunu yapacağız", segmentId: "2" });
    expect(signal).toBe("NoteTakingDetected");
  });

  it("returns null for neutral speech", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ali", text: "bugün hava güzel", segmentId: "3" });
    expect(signal).toBeNull();
  });
});
