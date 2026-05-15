import type { TTSAdapter } from "./TTSService";

export class MockTTSAdapter implements TTSAdapter {
  async synthesize(text: string): Promise<{ requestId: string; durationMs: number }> {
    const durationMs = Math.max(500, text.length * 60);
    await new Promise((resolve) => setTimeout(resolve, durationMs));
    return { requestId: crypto.randomUUID(), durationMs };
  }
}
