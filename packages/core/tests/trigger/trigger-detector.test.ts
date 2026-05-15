import { describe, expect, it } from "vitest";
import { detectTrigger } from "../../src/trigger/TriggerDetector";

describe("TriggerDetector", () => {
  it("exact match returns confidence 1", () => {
    const r = detectTrigger("toplantıya başlıyoruz");
    expect(r).toEqual({ matched: true, phrase: "toplantıya başlıyoruz", confidence: 1, strategy: "exact" });
  });

  it("fuzzy match returns confidence > 0.75", () => {
    const r = detectTrigger("toplantiya basliyalim");
    expect(r.matched).toBe(true);
    expect(r.strategy).toBe("fuzzy");
    expect(r.confidence).toBeGreaterThan(0.75);
  });

  it("no match returns matched false", () => {
    const r = detectTrigger("bugün hava güzel");
    expect(r.matched).toBe(false);
    expect(r.confidence).toBe(0);
  });
});
