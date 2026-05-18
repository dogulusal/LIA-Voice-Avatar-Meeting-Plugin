# LIA Voice Avatar Prototype

> Case study: SDK-independent demonstration of TTS orchestration, formal state management, real-time sync, and deterministic replay.

## Quickstart

```bash
git clone <repo>
cd lia-voice-avatar
npm install
npm run dev:core
npm run dev:ui
https://localhost:5173/
```

## Environment

| Variable | Default | Purpose |
|---|---|---|
| ELEVENLABS_API_KEY | (none) | Optional real TTS |
| TRANSCRIPT_SOURCE | mock-scenario | `mock-scenario` or `lia-sdk` adapter path |
| LOG_LEVEL | info | Pino log level |
| PORT | 8080 | WebSocket server port |

## CI Stages

| Stage | Command | Purpose |
|---|---|---|
| lint | npm run lint | Static analysis |
| typecheck | npm run typecheck | Compile-time safety |
| unit | npm run test:unit | Isolated logic |
| integration | npm run test:integration | Multi-component behavior |
| scenario replay | npm run test:scenario | Deterministic timeline playback |
| snapshot | npm run test:snapshot | Regression guard |

## Why Deterministic Replay Matters

- Debugging: reproduce exact event sequences without a live meeting.
- Regression detection: snapshot tests catch unintended state changes.
- Reproducible QA: the same scenario produces the same output every time.
- Scenario simulation: 8 fixtures cover the happy path and edge cases.

## ADR Index

| ADR | Topic |
|---|---|
| [001](docs/adr/001-port-adapter-pattern.md) | Port/Adapter pattern |
| [002](docs/adr/002-fsm-transition-table.md) | FSM transition table design |
| [003](docs/adr/003-mock-first-strategy.md) | Mock-first delivery strategy |
| [004](docs/adr/004-tts-vendor-selection.md) | TTS vendor selection |
| [005](docs/adr/005-websocket-vs-sse.md) | WebSocket vs SSE |
| [006](docs/adr/006-event-store-design.md) | EventStore and replayability |
| [007](docs/adr/007-speech-interruption-policy.md) | Speech interruption policy |
| [008](docs/adr/008-out-of-scope-decisions.md) | Out-of-scope decisions |
