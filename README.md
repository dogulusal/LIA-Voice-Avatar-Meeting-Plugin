# LIA – Voice & Avatar Meeting Plugin

> **SDK-independent prototype** that demonstrates TTS orchestration, a formal finite-state machine, real-time WebSocket sync, and deterministic scenario replay — all without a live meeting platform.

---

## Table of Contents

1. [What Is This?](#what-is-this)
2. [Prerequisites](#prerequisites)
3. [Installation](#installation)
4. [Running the Project](#running-the-project)
5. [Environment Variables](#environment-variables)
6. [Project Structure](#project-structure)
7. [How It Works](#how-it-works)
   - [State Machine](#state-machine)
   - [Trigger Detection](#trigger-detection)
   - [Heuristic Engine](#heuristic-engine)
   - [TTS (Text-to-Speech)](#tts-text-to-speech)
   - [Avatar Bridge (WebSocket)](#avatar-bridge-websocket)
8. [Running Tests](#running-tests)
9. [Test Scenarios](#test-scenarios)
10. [Known Issues in This Commit](#known-issues-in-this-commit)

---

## What Is This?

LIA is a voice-driven AI meeting assistant. This repository is a standalone, runnable prototype that can be used to:

- Explore the state machine that governs LIA's behaviour.
- Replay canned meeting transcripts and observe how states, TTS events, and avatar cues are produced.
- Run the full test suite (unit, integration, scenario replay, snapshot) without any external service account.

No ElevenLabs API key, no meeting SDK, no cloud dependency is required to run or test the project.

---

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Node.js | 20 LTS |
| npm | 10 |

> **Windows note:** all `npm run` commands work in PowerShell and CMD without extra setup.

---

## Installation

```bash
git clone https://github.com/dogulusal/LIA-Voice-Avatar-Meeting-Plugin.git
cd "LIA-Voice-Avatar-Meeting-Plugin"
npm install
```

`npm install` at the workspace root installs dependencies for all three packages (`core`, `ui`, `scenarios`) in one step.

---

## Running the Project

Open **two terminals** side by side:

**Terminal 1 – backend (WebSocket + HTTP server)**
```bash
npm run dev:core
# Starts on http://localhost:8080
# WebSocket endpoint: ws://localhost:8080
```

**Terminal 2 – frontend (React UI)**
```bash
npm run dev:ui
# Opens https://localhost:5173  (self-signed cert — accept browser warning)
```

Then open **https://localhost:5173** in your browser.

### What you will see

- LIA avatar panel showing the current FSM state (`IDLE`, `LISTENING`, `SPEAKING`, `THINKING`, `NOTE_TAKING`).
- A scenario selector — pick one of the 8 built-in scenarios from the dropdown and press **Replay**.
- A microphone toggle for live barge-in: activate the mic, say **"LIA"** while the avatar is speaking to interrupt it.
- A notes panel that fills when the heuristic engine detects a decision phrase.

---

## Environment Variables

All variables are **optional**. Create a `.env` file in the project root if you want to override defaults.

| Variable | Default | Description |
|----------|---------|-------------|
| `ELEVENLABS_API_KEY` | _(none)_ | When set, real ElevenLabs TTS is used. When absent, a mock adapter plays silent timing events. |
| `TRANSCRIPT_SOURCE` | `mock-scenario` | `mock-scenario` replays the active scenario file. Set to an adapter path to connect a live source. |
| `LOG_LEVEL` | `info` | Pino log level: `trace` / `debug` / `info` / `warn` / `error`. |
| `PORT` | `8080` | HTTP + WebSocket server port. |

> **Tip:** for local testing you do not need any `.env` file at all. The mock TTS adapter and scenario source work out of the box.

---

## Project Structure

```
├── packages/
│   ├── core/                  # Node.js backend
│   │   └── src/
│   │       ├── server.ts      # Entry point — HTTP + WebSocket
│   │       ├── state/         # Finite state machine
│   │       │   ├── StateOrchestrator.ts
│   │       │   ├── transitions.ts   # All valid state transitions
│   │       │   └── types.ts         # State / Signal / Context types
│   │       ├── heuristic/     # Classifies transcript → Signal
│   │       ├── trigger/       # Wake-word / trigger phrase detection
│   │       ├── tts/           # TTS adapters (Mock + ElevenLabs)
│   │       ├── transcript/    # Normaliser + hub + scenario source
│   │       ├── events/        # Append-only EventStore + domain events
│   │       ├── ws/            # AvatarBridge: WebSocket broadcast helpers
│   │       └── time/          # Mockable Clock abstraction
│   ├── ui/                    # React frontend (Vite + TypeScript)
│   │   └── src/
│   │       ├── App.tsx        # Root component
│   │       └── components/    # AvatarScene, StatePanel, NotesPanel …
│   └── scenarios/             # JSON scenario fixtures
│       ├── 01-happy-path.json
│       ├── 02-no-trigger.json
│       └── … (8 total)
├── vitest.workspace.ts        # Test project definitions
├── tsconfig.base.json
└── package.json               # Workspace root
```

---

## How It Works

### State Machine

LIA's behaviour is driven by a strict FSM with five states:

```
IDLE → SPEAKING → LISTENING → THINKING → LISTENING
                           ↘ NOTE_TAKING → LISTENING
```

| From | Signal | To | Guard |
|------|--------|----|-------|
| `IDLE` | `TriggerMatched` | `SPEAKING` | — |
| `LISTENING` | `TriggerMatched` | `SPEAKING` | `!sessionTriggered` |
| `LISTENING` | `TTSStarted` | `SPEAKING` | — |
| `SPEAKING` | `TTSEnded` | `LISTENING` | — |
| `SPEAKING` | `TTSEndedToThinking` | `THINKING` | — |
| `SPEAKING` | `TTSEndedToNoteTaking` | `NOTE_TAKING` | — |
| `SPEAKING` | `TTSEndedToIdle` | `IDLE` | — |
| `SPEAKING` | `BargeInDetected` | `LISTENING` | — |
| `THINKING` | `ThinkingTimeout` | `LISTENING` | after 15 s |
| `NOTE_TAKING` | `NoteTakingTimeout` | `LISTENING` | after 15 s |
| `IDLE` | `MicActivated` | `LISTENING` | — |

Signals that arrive in an unexpected state are rejected and logged as `StateTransitionRejected` events — the FSM never enters an inconsistent state.

### Trigger Detection

LIA wakes up when she hears one of these exact (or fuzzy-matched) phrases:

- `"toplantıya başlıyoruz"` / `"hadi başlayalım"` / `"toplantı başlasın"`
- `"meeting started"` / `"let's start"` / `"let's begin"`

Fuzzy matching uses edit-distance tolerance to handle minor transcription errors.

### Heuristic Engine

After LIA is active, every incoming transcript segment is classified:

| Signal produced | Example phrases (Turkish) |
|----------------|--------------------------|
| `MeetingEndDetected` | _"toplantıyı bitirebiliriz"_, _"hepsi bu kadar"_ |
| `NoteTakingDetected` | _"kararlaştırdık"_, _"aksiyon"_, _"not alalım"_ |
| `ThinkingDetected` | _"ne düşünüyorsun"_, _"fikrin ne"_, _"analiz et"_ |

Priority order: `MeetingEnd` > `NoteTaking` > `Thinking`.

### TTS (Text-to-Speech)

| Mode | When used | Behaviour |
|------|-----------|-----------|
| **Mock** (default) | No `ELEVENLABS_API_KEY` | Emits `start`/`end` events with zero audio; safe for CI and offline testing. |
| **ElevenLabs** | API key present | Streams real audio; aborts cleanly on barge-in. |

The `TTSService` wraps both adapters behind a common event interface so the rest of the system is adapter-agnostic.

### Avatar Bridge (WebSocket)

`AvatarBridge` multiplexes state changes, TTS events, and notes over a single WebSocket connection on `ws://localhost:8080`. The React UI connects here and re-renders on each message.

Message types: `state`, `tts:speak`, `tts:end`, `tts:abort`, `note`.

---

## Running Tests

```bash
# Full CI pipeline (lint + typecheck + all test suites)
npm run ci

# Individual suites
npm run test:unit          # Isolated unit tests (core + UI)
npm run test:integration   # Multi-component E2E flow (in-process)
npm run test:scenario      # Deterministic scenario replay
npm run test:snapshot      # Timeline snapshot regression guard
```

Expected result on a clean checkout: **39 tests across 11 files, all pass**.

### Test architecture

| Suite | What it covers |
|-------|---------------|
| **unit** | EventStore, StateOrchestrator, HeuristicEngine, TriggerDetector, TTSService, AvatarBridge, Clock, TranscriptHub, Normalizer, UI component render |
| **integration** | Full pipeline: scenario → hub → heuristic → SM → TTS → WS broadcast |
| **scenario** | Replay each of the 8 JSON fixtures; verify final FSM state matches `expectedOutcome` |
| **snapshot** | Freeze a timeline JSON and fail if it changes unexpectedly |

---

## Test Scenarios

Eight fixtures live in `packages/scenarios/`. Each is a self-contained JSON file with timestamped transcript events.

| # | File | Description | Expected outcome |
|---|------|-------------|-----------------|
| 1 | `01-happy-path.json` | Trigger → welcome → question → decision | `IDLE→SPEAKING→LISTENING→THINKING→NOTE_TAKING` |
| 2 | `02-no-trigger.json` | Conversation without wake-word; LIA stays silent | LIA never enters `SPEAKING` |
| 3 | `03-late-trigger.json` | Wake-word arrives after a long pause | Trigger still fires; no false positives before |
| 4 | `04-question-to-lia.json` | Direct question addressed to LIA | `ThinkingDetected` → `THINKING` |
| 5 | `05-decision-made.json` | Decision phrase in transcript | `NoteTakingDetected` → `NOTE_TAKING` + note logged |
| 6 | `06-edge-tts-fail.json` | TTS adapter throws; service recovers | FSM returns to `LISTENING` gracefully |
| 7 | `07-fuzzy-trigger.json` | Wake-word with a typo in transcript | Fuzzy match fires; same outcome as #1 |
| 8 | `08-rapid-triggers.json` | Two triggers in quick succession | `sessionTriggered` guard blocks the second one |

---

## Known Issues in This Commit

The following tests **fail** on this commit. They are tracked and will be fixed in a subsequent commit:

| Test | File | Failure |
|------|------|---------|
| `transitions LISTENING -> THINKING on ThinkingDetected` | `state-orchestrator.test.ts:48` | `LISTENING → THINKING` transition missing from `transitions.ts` |
| `auto-transitions THINKING -> LISTENING after 5000ms timeout` | `state-orchestrator.test.ts:56` | Same root cause; plus timeout constant is 15 000 ms instead of 5 000 ms |
| `auto-transitions NOTE_TAKING -> LISTENING after 3000ms timeout` | `state-orchestrator.test.ts:66` | Timeout constant is 15 000 ms instead of 3 000 ms |

Run `npm run test:unit` to observe them. All other suites (integration, scenario, snapshot) pass.
