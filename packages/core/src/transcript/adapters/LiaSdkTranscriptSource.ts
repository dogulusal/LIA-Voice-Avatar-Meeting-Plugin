import type { TranscriptSegment, TranscriptSource } from "../TranscriptSource";

export class LiaSdkTranscriptSource implements TranscriptSource {
  async start(_onSegment: (s: TranscriptSegment) => void): Promise<void> {
    throw new Error("LIA SDK adapter is a handoff skeleton. Integrate real SDK in production.");
  }

  async stop(): Promise<void> {
    // no-op in skeleton
  }
}
