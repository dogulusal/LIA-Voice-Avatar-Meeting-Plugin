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

export function ScenarioSelector({ onSelect }: { onSelect: (name: string) => void }) {
  return (
    <div>
      <label>Scenario: </label>
      <select onChange={(e) => onSelect(e.target.value)}>
        {SCENARIOS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <button onClick={() => fetch("/api/scenario/play", { method: "POST" })}>▶ Play</button>
    </div>
  );
}
