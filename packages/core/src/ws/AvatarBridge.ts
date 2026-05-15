import type { WebSocketServer } from "ws";
import type { EventStore } from "../events/EventStore";
import { logger } from "../logging/logger";
import { randomUUID } from "node:crypto";

const PROTOCOL_VERSION = 1;

export class AvatarBridge {
  constructor(
    private readonly wss: WebSocketServer,
    private readonly store: EventStore,
  ) {
    this.wss.on("connection", (ws) => {
      logger.info("WS client connected");
      ws.on("close", () => {
        this.store.appendWithTs({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "WSDisconnected",
          payload: { clientId: "unknown", reason: "client closed" },
        } as any);
      });
    });
  }

  broadcastState(state: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "STATE_CHANGE",
      ts: Date.now(),
      payload: { state },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }
}
