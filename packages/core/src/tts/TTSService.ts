import { EventEmitter } from "node:events";

export interface TTSAdapter {
  synthesize(text: string): Promise<{ requestId: string; durationMs: number }>;
}

export enum InterruptPolicy {
  DROP = "DROP",
  QUEUE = "QUEUE",
  INTERRUPT = "INTERRUPT",
}

export class TTSService extends EventEmitter {
  private speaking = false;
  private readonly policy = InterruptPolicy.DROP;

  constructor(private readonly adapter: TTSAdapter) {
    super();
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  async speak(text: string): Promise<void> {
    if (this.speaking && this.policy === InterruptPolicy.DROP) return;

    this.speaking = true;
    const requestId = crypto.randomUUID();
    this.emit("start", { text, requestId });

    try {
      const result = await this.adapter.synthesize(text);
      this.emit("end", { requestId: result.requestId, durationMs: result.durationMs });
    } finally {
      this.speaking = false;
    }
  }
}
