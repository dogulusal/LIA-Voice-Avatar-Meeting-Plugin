const SCENARIOS = [
  "01-happy-path",
  "02-no-trigger",
  "03-late-trigger",
  "04-question-to-lia",
  "05-decision-made",
  "06-edge-tts-fail",
  "07-fuzzy-trigger",
  "08-rapid-triggers",
];

export function ScenarioSelector({
  selected,
  onSelect,
  onPlay,
  playing,
}: {
  selected: string;
  onSelect: (name: string) => void;
  onPlay: (name: string) => void;
  playing?: boolean;
}) {
  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <select
          value={selected}
          onChange={(e) => onSelect(e.target.value)}
          style={{
            flex: 1,
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.15)",
            background: "rgba(255,255,255,0.06)",
            color: "#e0e0e0",
            fontSize: 13,
            outline: "none",
          }}
        >
          {SCENARIOS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button
          disabled={Boolean(playing)}
          onClick={() => onPlay(selected)}
          style={{
            padding: "8px 20px",
            borderRadius: 10,
            border: "1px solid rgba(83,74,183,0.5)",
            background: "rgba(83,74,183,0.2)",
            color: "#a78bfa",
            cursor: playing ? "not-allowed" : "pointer",
            fontSize: 13,
            fontWeight: 600,
            transition: "all 0.2s ease",
            opacity: playing ? 0.5 : 1,
          }}
        >
          {playing ? "⏳ Oynatılıyor..." : "▶ Oynat"}
        </button>
      </div>
      <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: "#8d8da8" }}>
        Senaryo seçimi tek başına animasyonu değiştirmez. Seçtikten sonra Oynat'a basarak yeni akışı başlatın.
      </p>
    </div>
  );
}
