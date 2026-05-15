import { describe, expect, it } from "vitest";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";

describe("TranscriptNormalizer", () => {
  it("normalizes speaker and text with Turkish locale", () => {
    const norm = new TranscriptNormalizer();
    const result = norm.normalize({ speaker: " İBRAHİM ", text: " Toplantıya BAŞLIYORUZ! ", segmentId: "1" });
    expect(result?.speaker).toBe("ibrahim");
    expect(result?.text).toBe("toplantıya başlıyoruz");
  });

  it("deduplicates by segmentId", () => {
    const norm = new TranscriptNormalizer();
    norm.normalize({ speaker: "a", text: "x", segmentId: "1" });
    const dup = norm.normalize({ speaker: "a", text: "x", segmentId: "1" });
    expect(dup).toBeNull();
  });
});
