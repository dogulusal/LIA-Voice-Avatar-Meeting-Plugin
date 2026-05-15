import type { WebSocketServer } from "ws";
import type { EventStore } from "../events/EventStore";
import type { Clock } from "../time/Clock";
import { logger } from "../logging/logger";
import { randomUUID } from "node:crypto";

const PROTOCOL_VERSION = 1;

export class AvatarBridge {
  constructor(
    private readonly wss: WebSocketServer,
    private readonly store: EventStore,
    private readonly clock: Clock = { now: Date.now, setTimeout: globalThis.setTimeout.bind(globalThis), clearTimeout: globalThis.clearTimeout.bind(globalThis) },
  ) {
    this.wss.on("connection", (ws) => {
      logger.info("WS client connected");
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
}
