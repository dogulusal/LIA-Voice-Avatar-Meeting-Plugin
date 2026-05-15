import { useState, useEffect, useCallback } from "react";
import { useAvatarSocket } from "./hooks/useAvatarSocket";
import { useSpeechSynthesis } from "./hooks/useSpeechSynthesis";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";
import { AvatarScene } from "./components/AvatarScene";
import { ScenarioSelector } from "./components/ScenarioSelector";
import { EventLog } from "./components/EventLog";
import { NoteList } from "./components/NoteList";
import { LiveTranscript } from "./components/LiveTranscript";

const CORE_API_BASE = "http://localhost:8080";

export default function App() {
  const { state, events, connected, pendingTTS, clearPendingTTS, sendLiveTranscript } = useAvatarSocket();
  const { speak, isSpeaking, audioLevel } = useSpeechSynthesis();
  const [liveLines, setLiveLines] = useState<string[]>([]);

  const handleTranscript = useCallback((text: string) => {
    setLiveLines((prev) => [...prev.slice(-19), text]);
    sendLiveTranscript(text);
  }, [sendLiveTranscript]);

  const { isListening, supported: micSupported, toggle: toggleMic } = useSpeechRecognition(handleTranscript);

  const [selectedScenario, setSelectedScenario] = useState("01-happy-path");
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<string>("");

  // When backend sends TTS_SPEAK, play it via browser speech synthesis
  useEffect(() => {
    if (pendingTTS) {
      speak(pendingTTS.text);
      clearPendingTTS();
    }
  }, [pendingTTS, speak, clearPendingTTS]);

  async function playScenario(name: string): Promise<void> {
    setPlaying(true);
    setStatus("");
    setLiveLines([]);

    try {
      const response = await fetch(`${CORE_API_BASE}/api/scenario/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: name }),
      });

      if (!response.ok) {
        throw new Error(`Play request failed with status ${response.status}`);
      }

      setStatus(`Senaryo başlatıldı: ${name}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Senaryo başlatılamadı");
    } finally {
      setPlaying(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #16213e 100%)",
      color: "#e0e0e0",
      fontFamily: "'Segoe UI', -apple-system, sans-serif",
    }}>
      <div style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: "24px 32px",
      }}>
        {/* Header */}
        <header style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 32,
          paddingBottom: 16,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}>
          <div>
            <h1 style={{
              margin: 0,
              fontSize: 28,
              fontWeight: 700,
              background: "linear-gradient(135deg, #a78bfa, #67e8f9)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              LIA Voice Avatar
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#888" }}>
              AI Meeting Assistant — Sesli Avatar Demo
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* Connection status */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 20,
              background: connected ? "rgba(29,158,117,0.15)" : "rgba(220,38,38,0.15)",
              border: `1px solid ${connected ? "rgba(29,158,117,0.3)" : "rgba(220,38,38,0.3)"}`,
              fontSize: 12,
            }}>
              <div style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: connected ? "#1D9E75" : "#dc2626",
              }} />
              {connected ? "Bağlı" : "Bağlantı Yok"}
            </div>

            {/* Microphone toggle */}
            {micSupported && (
              <button
                onClick={toggleMic}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 20,
                  border: `1px solid ${isListening ? "rgba(220,38,38,0.5)" : "rgba(29,158,117,0.5)"}`,
                  background: isListening ? "rgba(220,38,38,0.15)" : "rgba(29,158,117,0.15)",
                  color: isListening ? "#f87171" : "#6ee7b7",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  transition: "all 0.2s ease",
                }}
              >
                {isListening ? "🔴 Mikrofon Kapat" : "🎙️ Mikrofon Aç"}
              </button>
            )}
          </div>
        </header>

        {/* Main content */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "380px 1fr",
          gap: 32,
        }}>
          {/* Left column - Avatar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <AvatarScene
              state={state}
              isSpeaking={isSpeaking}
              audioLevel={audioLevel}
            />

            {/* Live transcript */}
            <LiveTranscript lines={liveLines} />
          </div>

          {/* Right column - Controls & Info */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Scenario controls */}
            <div style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              padding: 20,
            }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#888", textTransform: "uppercase", letterSpacing: 1 }}>
                Senaryo Kontrolü
              </h3>
              <ScenarioSelector
                selected={selectedScenario}
                onSelect={setSelectedScenario}
                onPlay={playScenario}
                playing={playing}
              />
              {status && (
                <p style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: status.startsWith("Senaryo başlatıldı") ? "#6ee7b7" : "#f87171",
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: status.startsWith("Senaryo başlatıldı") ? "rgba(29,158,117,0.1)" : "rgba(220,38,38,0.1)",
                }}>{status}</p>
              )}
            </div>

            {/* Notes panel */}
            <div style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              padding: 20,
            }}>
              <NoteList events={events} />
            </div>

            {/* Event log */}
            <div style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              padding: 20,
              flex: 1,
            }}>
              <EventLog events={events} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
