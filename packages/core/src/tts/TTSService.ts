import { EventEmitter } from "node:events";

export interface TTSAdapter {
  synthesize(text: string): Promise<{ requestId: string; durationMs: number }>;
  abort?(): void;
}

export enum InterruptPolicy {
  DROP = "DROP",
  QUEUE = "QUEUE",
  INTERRUPT = "INTERRUPT",
}

export class TTSService extends EventEmitter {
  private speaking = false;
  private readonly policy = InterruptPolicy.DROP;
  private currentRequestId: string | null = null;

  constructor(private readonly adapter: TTSAdapter) {
    super();
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  abort(): void {
    if (this.adapter.abort) {
      this.adapter.abort();
    }
    if (this.speaking) {
      const requestId = this.currentRequestId;
      this.speaking = false;
      this.currentRequestId = null;
      this.emit("end", { requestId, durationMs: 0 });
    }
  }

  async speak(text: string): Promise<void> {
    if (this.speaking && this.policy === InterruptPolicy.DROP) return;

    this.speaking = true;
    const requestId = crypto.randomUUID();
    this.currentRequestId = requestId;
    this.emit("start", { text, requestId });

    try {
      const result = await this.adapter.synthesize(text);
      this.emit("end", { requestId: result.requestId, durationMs: result.durationMs });
    } finally {
      this.speaking = false;
      this.currentRequestId = null;
    }
  }
}
