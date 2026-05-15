type Event = { v: number; type: string; ts: number; payload: any };

export function EventLog({ events }: { events: Event[] }) {
  return (
    <div style={{ maxHeight: 300, overflow: "auto", fontSize: 12, fontFamily: "monospace" }}>
      <h3>Event Log</h3>
      {events.length === 0 && <p>No events yet</p>}
      {[...events].reverse().map((e, i) => (
        <div key={i} style={{ borderBottom: "1px solid #eee", padding: "4px 0" }}>
          <span style={{ color: "#888" }}>{new Date(e.ts).toLocaleTimeString()}</span>{" "}
          <strong>{e.type}</strong> → {JSON.stringify(e.payload)}
        </div>
      ))}
    </div>
  );
}
