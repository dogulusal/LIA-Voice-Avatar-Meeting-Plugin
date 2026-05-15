import { useEffect, useRef, useState, useCallback } from "react";

type WSMessage = { v: number; type: string; ts: number; payload: Record<string, unknown> };

type TTSRequest = { text: string; requestId: string };

export function useAvatarSocket(url = "ws://localhost:8080") {
  const [state, setState] = useState("IDLE");
  const [events, setEvents] = useState<WSMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [pendingTTS, setPendingTTS] = useState<TTSRequest | null>(null);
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

        if (msg.type === "TTS_SPEAK") {
          const { text, requestId } = msg.payload as { text: string; requestId: string };
          setPendingTTS({ text, requestId });
        }

        if (msg.type === "TTS_END") {
          setPendingTTS(null);
        }

        setEvents((prev) => [...prev.slice(-49), msg]);
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, [url]);

  const sendLiveTranscript = useCallback((text: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: "LIVE_TRANSCRIPT",
        payload: { text, speaker: "user" },
      }));
    }
  }, []);

  const clearPendingTTS = useCallback(() => {
    setPendingTTS(null);
  }, []);

  return { state, events, connected, pendingTTS, clearPendingTTS, sendLiveTranscript };
}
