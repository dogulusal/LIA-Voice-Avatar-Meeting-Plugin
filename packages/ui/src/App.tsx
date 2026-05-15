import { useState } from "react";
import { useAvatarSocket } from "./hooks/useAvatarSocket";
import { Avatar } from "./components/Avatar";
import { StateBadge } from "./components/StateBadge";
import { ScenarioSelector } from "./components/ScenarioSelector";
import { EventLog } from "./components/EventLog";
import { NoteList } from "./components/NoteList";

const CORE_API_BASE = "http://localhost:8080";

export default function App() {
  const { state, events, connected } = useAvatarSocket();
  const [selectedScenario, setSelectedScenario] = useState("01-happy-path");
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<string>("");

  async function playScenario(name: string): Promise<void> {
    setPlaying(true);
    setStatus("");

    try {
      const response = await fetch(`${CORE_API_BASE}/api/scenario/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: name }),
      });

      if (!response.ok) {
        throw new Error(`Play request failed with status ${response.status}`);
      }

      setStatus(`Scenario started: ${name}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to start scenario");
    } finally {
      setPlaying(false);
    }
  }

  return (
    <main style={{ padding: 24, maxWidth: 800, margin: "0 auto" }}>
      <h1>LIA Voice Avatar — Demo</h1>
      <div style={{ marginBottom: 8, fontSize: 12, color: connected ? "green" : "red" }}>
        {connected ? "● Connected" : "○ Disconnected"}
      </div>
      <ScenarioSelector
        selected={selectedScenario}
        onSelect={setSelectedScenario}
        onPlay={playScenario}
        playing={playing}
      />
      {status && <p style={{ marginTop: 8, fontSize: 12 }}>{status}</p>}
      <div style={{ display: "flex", gap: 32, marginTop: 24 }}>
        <Avatar state={state} />
        <div>
          <StateBadge state={state} />
          <NoteList events={events} />
          <EventLog events={events} />
        </div>
      </div>
    </main>
  );
}
