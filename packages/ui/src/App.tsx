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
  const { speak, cancel, isSpeaking, audioLevel } = useSpeechSynthesis();
  const { state, events, connected, pendingTTS, clearPendingTTS, sendLiveTranscript } = useAvatarSocket({
    onAbort: cancel,
  });
  const [liveLines, setLiveLines] = useState<string[]>([]);
  const [manualTranscript, setManualTranscript] = useState("");
  const [isFarewell, setIsFarewell] = useState(false);

  // Effective state: keep SPEAKING visually until browser speech actually ends
  const effectiveState = (isSpeaking && state !== "SPEAKING") ? "SPEAKING" : state;

  const handleTranscript = useCallback((text: string) => {
    setLiveLines((prev) => [...prev.slice(-19), text]);
    sendLiveTranscript(text);
  }, [sendLiveTranscript]);

  const { isListening, supported: micSupported, toggle: toggleMic, error: micError, interimText } = useSpeechRecognition(handleTranscript);

  const [selectedScenario, setSelectedScenario] = useState("01-happy-path");
  const [playing, setPlaying] = useState(false);
  const [liveStarting, setLiveStarting] = useState(false);
  const [status, setStatus] = useState<string>("");

  // When backend sends TTS_SPEAK, play it via browser speech synthesis
  useEffect(() => {
    if (pendingTTS) {
      const text = pendingTTS.text;
      // Detect farewell speech for wave animation
      if (text.includes("görüşmek üzere") || text.includes("hoşçakalın") || text.includes("iyi günler")) {
        setIsFarewell(true);
      }
      speak(text);
      clearPendingTTS();
    }
  }, [pendingTTS, speak, clearPendingTTS]);

  async function playScenario(name: string): Promise<void> {
    setPlaying(true);
    setStatus("");
    setLiveLines([]);
    setIsFarewell(false);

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

  function sendManualTranscript(): void {
    const text = manualTranscript.trim();
    if (!text) return;
    handleTranscript(text);
    setManualTranscript("");
  }

  async function handleLiveMode(name: string): Promise<void> {
    setLiveStarting(true);
    setStatus("");
    setLiveLines([]);

    try {
      const response = await fetch(`${CORE_API_BASE}/api/live/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: name }),
      });

      if (!response.ok) {
        const err = await response.json() as { error?: string };
        throw new Error(err.error ?? "Live mode başlatılamadı");
      }

      const data = await response.json() as { meetingTopic?: string };
      setStatus(`Canlı mod başladı — dinleniyor (${data.meetingTopic ?? name})`);

      if (!isListening) {
        void toggleMic();
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Hata oluştu");
    } finally {
      setLiveStarting(false);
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
            <button
              onClick={() => { void toggleMic(); }}
              disabled={!micSupported}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 20,
                border: `1px solid ${isListening ? "rgba(220,38,38,0.5)" : "rgba(29,158,117,0.5)"}`,
                background: isListening ? "rgba(220,38,38,0.15)" : "rgba(29,158,117,0.15)",
                color: isListening ? "#f87171" : "#6ee7b7",
                cursor: micSupported ? "pointer" : "not-allowed",
                opacity: micSupported ? 1 : 0.55,
                fontSize: 13,
                fontWeight: 600,
                transition: "all 0.2s ease",
              }}
              title={micSupported ? "Mikrofon dinlemeyi aç/kapat" : "Tarayıcınız SpeechRecognition API desteklemiyor"}
            >
              {!micSupported ? "Mikrofon Desteklenmiyor" : isListening ? "🔴 Mikrofon Kapat" : "🎙️ Mikrofon Aç"}
            </button>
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
              state={effectiveState}
              isSpeaking={isSpeaking}
              audioLevel={audioLevel}
              isFarewell={isFarewell}
            />

            {/* Live transcript */}
            <LiveTranscript lines={interimText ? [...liveLines, `💬 ${interimText}...`] : liveLines} />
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
                onLiveMode={handleLiveMode}
                playing={playing}
                liveStarting={liveStarting}
              />
              {status && (
                <p style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: (status.startsWith("Senaryo başlatıldı") || status.startsWith("Canlı mod başladı")) ? "#6ee7b7" : "#f87171",
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: (status.startsWith("Senaryo başlatıldı") || status.startsWith("Canlı mod başladı")) ? "rgba(29,158,117,0.1)" : "rgba(220,38,38,0.1)",
                }}>{status}</p>
              )}

              {!connected && (
                <p style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: "#f87171",
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: "rgba(220,38,38,0.1)",
                }}>
                  Core sunucusu bağlı değil. Önce dev:core çalışmalı.
                </p>
              )}

              {!micSupported && (
                <p style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: "#fbbf24",
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: "rgba(251,191,36,0.12)",
                }}>
                  Bu tarayıcı canlı ses tanıma desteklemiyor. Chrome/Edge kullan veya aşağıdan test metni gönder.
                </p>
              )}

              {micError && (
                <p style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: "#f87171",
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: "rgba(220,38,38,0.1)",
                }}>
                  Mikrofon hatası: {micError}
                </p>
              )}

              <div style={{
                marginTop: 12,
                display: "flex",
                gap: 8,
              }}>
                <input
                  value={manualTranscript}
                  onChange={(e) => setManualTranscript(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") sendManualTranscript();
                  }}
                  placeholder="Canlı transcript test metni"
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "rgba(255,255,255,0.06)",
                    color: "#e0e0e0",
                    padding: "10px 12px",
                    fontSize: 13,
                  }}
                />
                <button
                  onClick={sendManualTranscript}
                  disabled={!manualTranscript.trim()}
                  style={{
                    borderRadius: 10,
                    border: "1px solid rgba(103,232,249,0.45)",
                    background: "rgba(103,232,249,0.14)",
                    color: "#67e8f9",
                    padding: "10px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: manualTranscript.trim() ? "pointer" : "not-allowed",
                    opacity: manualTranscript.trim() ? 1 : 0.6,
                  }}
                >
                  Canlı Metin Gönder
                </button>
              </div>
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
