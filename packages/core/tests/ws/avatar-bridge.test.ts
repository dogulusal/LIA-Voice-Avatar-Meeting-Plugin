import { describe, expect, it, afterEach, vi, beforeEach } from "vitest";
import { WebSocketServer, WebSocket } from "ws";
import { AvatarBridge } from "../../src/ws/AvatarBridge";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("AvatarBridge", () => {
  let wss: WebSocketServer;

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    wss?.close();
  });

  it("broadcasts versioned state change to connected client", async () => {
    vi.useRealTimers();
    wss = new WebSocketServer({ port: 0 });
    const port = (wss.address() as any).port;
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const bridge = new AvatarBridge(wss, store, clock);

    const client = new WebSocket(`ws://localhost:${port}`);
    await new Promise((r) => client.on("open", r));

    const received: any[] = [];
    client.on("message", (data) => received.push(JSON.parse(data.toString())));

    bridge.broadcastState("SPEAKING");
    await new Promise<void>((resolve) => {
      const check = () => received.length > 0 ? resolve() : globalThis.setTimeout(check, 10);
      globalThis.setTimeout(check, 10);
    });

    expect(received[0]).toMatchObject({
      v: 1,
      type: "STATE_CHANGE",
      payload: { state: "SPEAKING" },
    });
    expect(received[0].ts).toBeTypeOf("number");

    client.close();
  });
});
