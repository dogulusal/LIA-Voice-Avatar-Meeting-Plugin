import { useState, useEffect } from "react";

const CORE_API_BASE = "http://localhost:8080";

type ScenarioInfo = {
  id: string;
  name: string;
  description: string;
  descriptionTr: string;
};

export function ScenarioSelector({
  selected,
  onSelect,
  onPlay,
  onLiveMode,
  playing,
  liveStarting,
}: {
  selected: string;
  onSelect: (name: string) => void;
  onPlay: (name: string) => void;
  onLiveMode?: (name: string) => void;
  playing?: boolean;
  liveStarting?: boolean;
}) {
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [description, setDescription] = useState("");

  useEffect(() => {
    fetch(`${CORE_API_BASE}/api/scenarios`)
      .then((res) => res.json())
      .then((data: { ok: boolean; scenarios: ScenarioInfo[] }) => {
        if (data.ok && data.scenarios.length > 0) {
          setScenarios(data.scenarios);
          const current = data.scenarios.find((s) => s.id === selected);
          if (current) setDescription(current.descriptionTr || current.description);
        }
      })
      .catch(() => {
        // Fallback: use hardcoded list if API is not available
      });
  }, []);

  useEffect(() => {
    const current = scenarios.find((s) => s.id === selected);
    setDescription(current?.descriptionTr || current?.description || "");
  }, [selected, scenarios]);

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
          {scenarios.length > 0
            ? scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)
            : <option value={selected}>{selected}</option>}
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
        {onLiveMode && (
          <button
            disabled={Boolean(liveStarting)}
            onClick={() => onLiveMode(selected)}
            style={{
              padding: "8px 20px",
              borderRadius: 10,
              border: "1px solid rgba(29,158,117,0.5)",
              background: "rgba(29,158,117,0.2)",
              color: "#6ee7b7",
              cursor: liveStarting ? "not-allowed" : "pointer",
              fontSize: 13,
              fontWeight: 600,
              transition: "all 0.2s ease",
              opacity: liveStarting ? 0.5 : 1,
            }}
          >
            {liveStarting ? "⏳ Başlatılıyor..." : "🎙️ Canlı Mod"}
          </button>
        )}
      </div>
      {description && (
        <p style={{
          marginTop: 8,
          marginBottom: 0,
          fontSize: 12,
          color: "#8d8da8",
          lineHeight: 1.5,
        }}>
          {description}
        </p>
      )}
      {!description && (
        <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: "#8d8da8" }}>
          Senaryo seçimi tek başına animasyonu değiştirmez. Seçtikten sonra Oynat veya Canlı Mod ile başlatın.
        </p>
      )}
    </div>
  );
}
