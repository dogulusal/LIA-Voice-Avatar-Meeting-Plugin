type Event = { v: number; type: string; ts: number; payload: any };

const TYPE_COLORS: Record<string, string> = {
  STATE_CHANGE: "#a78bfa",
  NOTE_TAKEN: "#fb923c",
  TTS_SPEAK: "#67e8f9",
  TTS_END: "#6ee7b7",
};

export function EventLog({ events }: { events: Event[] }) {
  return (
    <div style={{ maxHeight: 300, overflow: "auto", fontSize: 12, fontFamily: "'Cascadia Code', 'Fira Code', monospace" }}>
      <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#888", textTransform: "uppercase", letterSpacing: 1, fontFamily: "inherit" }}>
        📊 Event Log
      </h3>
      {events.length === 0 && <p style={{ color: "#666", fontSize: 13 }}>Henüz event yok</p>}
      {[...events].reverse().map((e, i) => (
        <div key={i} style={{
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          padding: "5px 0",
        }}>
          <span style={{ color: "#555" }}>{new Date(e.ts).toLocaleTimeString()}</span>{" "}
          <strong style={{ color: TYPE_COLORS[e.type] ?? "#888" }}>{e.type}</strong>
          <span style={{ color: "#555" }}> → </span>
          <span style={{ color: "#888" }}>{JSON.stringify(e.payload)}</span>
        </div>
      ))}
    </div>
  );
}
