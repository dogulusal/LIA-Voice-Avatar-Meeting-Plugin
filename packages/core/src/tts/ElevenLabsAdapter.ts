import type { TTSAdapter } from "./TTSService";

export class ElevenLabsAdapter implements TTSAdapter {
  private abortController: AbortController | null = null;

  constructor(private readonly apiKey = process.env.ELEVENLABS_API_KEY ?? "") {}

  async synthesize(text: string): Promise<{ requestId: string; durationMs: number }> {
    if (!this.apiKey) throw new Error("ELEVENLABS_API_KEY not configured");

    const requestId = crypto.randomUUID();
    const start = Date.now();
    this.abortController = new AbortController();

    const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/default/stream", {
      method: "POST",
      headers: {
        "xi-api-key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
      signal: this.abortController.signal,
    });

    if (!response.ok) throw new Error(`ElevenLabs API error: ${response.status}`);

    await response.arrayBuffer();
    this.abortController = null;
    return { requestId, durationMs: Date.now() - start };
  }

  abort(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}
