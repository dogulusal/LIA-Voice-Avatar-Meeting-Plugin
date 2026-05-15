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
      <label>Scenario: </label>
      <select value={selected} onChange={(e) => onSelect(e.target.value)}>
        {SCENARIOS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <button disabled={Boolean(playing)} onClick={() => onPlay(selected)}>
        {playing ? "Playing..." : "▶ Play"}
      </button>
    </div>
  );
}
