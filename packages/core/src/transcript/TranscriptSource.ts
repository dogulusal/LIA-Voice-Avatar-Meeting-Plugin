export type TranscriptSegment = {
  speaker: string;
  text: string;
  segmentId: string;
};

export interface TranscriptSource {
  start(onSegment: (s: TranscriptSegment) => void): Promise<void>;
  stop(): Promise<void>;
}
