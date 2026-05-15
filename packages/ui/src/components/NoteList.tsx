type Event = { type: string; ts: number; payload: Record<string, unknown> };

export function NoteList({ events }: { events: Event[] }) {
  const noteEvents = events.filter((e) => e.type === "NOTE_TAKEN").slice(-10).reverse();

  return (
    <section>
      <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#888", textTransform: "uppercase", letterSpacing: 1 }}>
        📝 Notlar
      </h3>
      {noteEvents.length === 0 && <p style={{ color: "#666", fontSize: 13 }}>Henüz not yok</p>}
      {noteEvents.map((e, i) => (
        <div key={i} style={{
          padding: "8px 12px",
          marginBottom: 6,
          borderRadius: 8,
          background: "rgba(216,90,48,0.08)",
          border: "1px solid rgba(216,90,48,0.15)",
        }}>
          <span style={{ fontSize: 11, color: "#888" }}>{new Date(e.ts).toLocaleTimeString()}</span>
          <div style={{ fontSize: 13, color: "#e0e0e0", marginTop: 2 }}>{String(e.payload.rawText ?? "")}</div>
        </div>
      ))}
    </section>
  );
}
