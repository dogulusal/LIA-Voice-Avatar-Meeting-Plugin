import type { WebSocketServer, WebSocket } from "ws";
import type { EventStore } from "../events/EventStore";
import type { Clock } from "../time/Clock";
import { logger } from "../logging/logger";
import { randomUUID } from "node:crypto";

const PROTOCOL_VERSION = 1;

export type LiveTranscriptHandler = (text: string, speaker: string) => void;

export class AvatarBridge {
  private onLiveTranscript: LiveTranscriptHandler | null = null;

  constructor(
    private readonly wss: WebSocketServer,
    private readonly store: EventStore,
    private readonly clock: Clock = { now: Date.now, setTimeout: globalThis.setTimeout.bind(globalThis), clearTimeout: globalThis.clearTimeout.bind(globalThis) },
  ) {
    this.wss.on("connection", (ws) => {
      logger.info("WS client connected");

      ws.on("message", (data) => {
        try {
          const msg = JSON.parse(String(data));
          if (msg.type === "LIVE_TRANSCRIPT" && typeof msg.payload?.text === "string") {
            logger.info({ text: msg.payload.text }, "Live transcript received");
            this.onLiveTranscript?.(msg.payload.text, msg.payload.speaker ?? "user");
          }
        } catch {
          // ignore malformed messages
        }
      });

      ws.on("close", () => {
        this.store.appendWithTs<import("../events/domain-events").WSDisconnected>({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "WSDisconnected",
          payload: { clientId: "unknown", reason: "client closed" },
        });
      });
    });
  }

  setLiveTranscriptHandler(handler: LiveTranscriptHandler): void {
    this.onLiveTranscript = handler;
  }

  broadcastState(state: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "STATE_CHANGE",
      ts: this.clock.now(),
      payload: { state },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  broadcastTTSSpeak(text: string, requestId: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "TTS_SPEAK",
      ts: this.clock.now(),
      payload: { text, requestId },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  broadcastTTSEnd(requestId: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "TTS_END",
      ts: this.clock.now(),
      payload: { requestId },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  broadcastNote(rawText: string, segmentId: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "NOTE_TAKEN",
      ts: this.clock.now(),
      payload: { rawText, sourceSegmentId: segmentId },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  broadcastTTSAbort(): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "TTS_ABORT",
      ts: this.clock.now(),
      payload: {},
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }
}
