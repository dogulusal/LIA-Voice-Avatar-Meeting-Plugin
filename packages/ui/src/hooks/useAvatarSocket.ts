import { useEffect, useRef, useState } from "react";

type WSMessage = { v: number; type: string; ts: number; payload: Record<string, unknown> };

export function useAvatarSocket(url = "ws://localhost:8080") {
  const [state, setState] = useState("IDLE");
  const [events, setEvents] = useState<WSMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        setTimeout(connect, 2000);
      };
      ws.onmessage = (e) => {
        const msg: WSMessage = JSON.parse(e.data);
        if (msg.type === "STATE_CHANGE") {
          setState((msg.payload as { state: string }).state);
        }
        setEvents((prev) => [...prev.slice(-49), msg]);
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, [url]);

  return { state, events, connected };
}
