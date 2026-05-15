import { describe, expect, it } from "vitest";
import { similarityRatio, normalizeTurkish, bestFuzzyScore } from "../../src/trigger/fuzzy";

describe("fuzzy utilities", () => {
  describe("similarityRatio", () => {
    it("returns 1 for identical strings", () => {
      expect(similarityRatio("hello", "hello")).toBe(1);
    });

    it("returns 0 for completely different strings of same length", () => {
      expect(similarityRatio("abc", "xyz")).toBeLessThan(0.5);
    });

    it("returns 1 for two empty strings", () => {
      expect(similarityRatio("", "")).toBe(1);
    });

    it("handles single character difference", () => {
      const ratio = similarityRatio("cat", "car");
      expect(ratio).toBeCloseTo(2 / 3);
    });
  });

  describe("normalizeTurkish", () => {
    it("maps Turkish characters to ASCII equivalents", () => {
      expect(normalizeTurkish("şığüöç")).toBe("siguoc");
    });

    it("maps uppercase Turkish characters", () => {
      expect(normalizeTurkish("ŞİĞÜÖÇ")).toBe("siguoc");
    });

    it("preserves non-Turkish characters", () => {
      expect(normalizeTurkish("hello world")).toBe("hello world");
    });

    it("handles ı (dotless i) correctly", () => {
      expect(normalizeTurkish("lıa")).toBe("lia");
    });
  });

  describe("bestFuzzyScore", () => {
    it("returns the best matching phrase", () => {
      const result = bestFuzzyScore("lia toplantıya katıl", [
        "toplantıya katıl",
        "merhaba dünya",
      ]);
      expect(result.phrase).toBe("toplantıya katıl");
      expect(result.score).toBeGreaterThan(0.5);
    });

    it("returns score 0 and empty phrase for empty phrase list", () => {
      const result = bestFuzzyScore("some text", []);
      expect(result).toEqual({ phrase: "", score: 0 });
    });
  });
});
