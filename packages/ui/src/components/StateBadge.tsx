const STATE_COLORS: Record<string, string> = {
  IDLE: "#888",
  LISTENING: "#1D9E75",
  SPEAKING: "#534AB7",
  THINKING: "#BA7517",
  NOTE_TAKING: "#D85A30",
};

export function StateBadge({ state }: { state: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: STATE_COLORS[state] ?? "#888" }} />
      <span>State: {state}</span>
    </div>
  );
}
