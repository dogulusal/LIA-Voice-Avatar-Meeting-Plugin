import type { TranscriptSegment } from "./TranscriptSource";

export class TranscriptNormalizer {
  private readonly seenIds = new Set<string>();

  normalize(input: TranscriptSegment): TranscriptSegment | null {
    if (this.seenIds.has(input.segmentId)) return null;
    this.seenIds.add(input.segmentId);

    const speaker = input.speaker.trim().toLocaleLowerCase("tr-TR");
    const text = input.text
      .trim()
      .toLocaleLowerCase("tr-TR")
      .replace(/[!?.,;:]+/g, "")
      .replace(/\s+/g, " ");

    return { speaker, text, segmentId: input.segmentId };
  }

  reset(): void {
    this.seenIds.clear();
  }
}
