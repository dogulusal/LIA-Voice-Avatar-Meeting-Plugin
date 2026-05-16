import type { TTSAdapter } from "./TTSService";

export class MockTTSAdapter implements TTSAdapter {
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private currentResolve: ((value: { requestId: string; durationMs: number }) => void) | null = null;
  private currentRequestId: string | null = null;

  async synthesize(text: string): Promise<{ requestId: string; durationMs: number }> {
    const durationMs = Math.max(500, text.length * 60);
    const requestId = crypto.randomUUID();
    this.currentRequestId = requestId;

    return new Promise((resolve) => {
      this.currentResolve = resolve;
      this.timeoutId = setTimeout(() => {
        this.timeoutId = null;
        this.currentResolve = null;
        this.currentRequestId = null;
        resolve({ requestId, durationMs });
      }, durationMs);
    });
  }

  abort(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.currentResolve) {
      this.currentResolve({ requestId: this.currentRequestId ?? "", durationMs: 0 });
      this.currentResolve = null;
    }
    this.currentRequestId = null;
  }
}
