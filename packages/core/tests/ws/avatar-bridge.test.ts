import { describe, expect, it, afterEach } from "vitest";
import { WebSocketServer, WebSocket } from "ws";
import { AvatarBridge } from "../../src/ws/AvatarBridge";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("AvatarBridge", () => {
  let wss: WebSocketServer;

  afterEach(() => {
    wss?.close();
  });

  it("broadcasts versioned state change to connected client", async () => {
    wss = new WebSocketServer({ port: 0 });
    const port = (wss.address() as any).port;
    const store = new EventStore(new SystemClock());
    const bridge = new AvatarBridge(wss, store);

    const client = new WebSocket(`ws://localhost:${port}`);
    await new Promise((r) => client.on("open", r));

    const received: any[] = [];
    client.on("message", (data) => received.push(JSON.parse(data.toString())));

    bridge.broadcastState("SPEAKING");
    await new Promise((r) => setTimeout(r, 50));

    expect(received[0]).toMatchObject({
      v: 1,
      type: "STATE_CHANGE",
      payload: { state: "SPEAKING" },
    });
    expect(received[0].ts).toBeTypeOf("number");

    client.close();
  });
});
