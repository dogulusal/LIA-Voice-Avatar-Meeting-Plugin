type Event = { type: string; ts: number; payload: Record<string, unknown> };

export function NoteList({ events }: { events: Event[] }) {
  const noteEvents = events.filter((e) => e.type === "NOTE_TAKEN").slice(-10).reverse();

  return (
    <section>
      <h3>Notes</h3>
      {noteEvents.length === 0 && <p>No notes yet</p>}
      {noteEvents.map((e, i) => (
        <div key={i}>
          <strong>{new Date(e.ts).toLocaleTimeString()}</strong>
          <div>{String(e.payload.rawText ?? "")}</div>
        </div>
      ))}
    </section>
  );
}
