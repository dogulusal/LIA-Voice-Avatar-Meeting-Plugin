import { useAvatarSocket } from "./hooks/useAvatarSocket";
import { Avatar } from "./components/Avatar";
import { StateBadge } from "./components/StateBadge";
import { ScenarioSelector } from "./components/ScenarioSelector";
import { EventLog } from "./components/EventLog";
import { NoteList } from "./components/NoteList";

export default function App() {
  const { state, events, connected } = useAvatarSocket();

  return (
    <main style={{ padding: 24, maxWidth: 800, margin: "0 auto" }}>
      <h1>LIA Voice Avatar — Demo</h1>
      <div style={{ marginBottom: 8, fontSize: 12, color: connected ? "green" : "red" }}>
        {connected ? "● Connected" : "○ Disconnected"}
      </div>
      <ScenarioSelector onSelect={(s) => console.log("selected:", s)} />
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
