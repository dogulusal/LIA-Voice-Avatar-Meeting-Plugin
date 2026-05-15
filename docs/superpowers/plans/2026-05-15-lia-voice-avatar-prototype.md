# LIA Voice Avatar Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 14-day, SDK-independent case-study prototype that first delivers visible demo value (voice + avatar + real-time state + note output), then hardens architecture with deterministic testing and documentation.

**Architecture:** TypeScript monorepo with backend core logic in `packages/core`, React demo UI in `packages/ui`, and scenario fixtures in `packages/scenarios`. All external dependencies sit behind ports/adapters. Domain events carry correlation and causation IDs through an append-only EventStore. Replay is deterministic through a Clock abstraction and Vitest fake timers.

**Tech Stack:** TypeScript 5.6+, Node.js 20, React 18 + Vite, WebSocket (`ws`), Vitest (workspace projects + fake timers), Pino, npm workspaces, Lottie React.

---

## Scope and Constraints

- In scope: visible demo behavior (intro speech, meeting topic speech, avatar animations for 4 states, note output panel), architecture quality, code organization, deterministic tests, replayability, event taxonomy with tracing, state machine rigor, structured logs, CI quality gates, concurrency policy documentation.
- In scope: integration-ready contracts (adapter skeleton + runtime source selection), without real SDK calls.
- Out of scope: real bot SDK integration execution, meeting platform integration execution, lip-sync, production polish, WebSocket heartbeat, AbortSignal/barge-in implementation, backpressure implementation, replay CLI.
- Default runtime path: mock transcript source + mock TTS.
- Optional runtime path: real ElevenLabs adapter via `ELEVENLABS_API_KEY`.
- Optional transcript runtime path: `TRANSCRIPT_SOURCE=lia-sdk` (stub adapter for integration handoff), default `TRANSCRIPT_SOURCE=mock-scenario`.

---

## Repository Structure

```
lia-voice-avatar/
├── package.json
├── tsconfig.base.json
├── vitest.workspace.ts
├── .gitignore
├── .github/workflows/ci.yml
├── README.md
├── docs/
│   ├── architecture.md
│   ├── state-machine.md
│   ├── event-taxonomy.md
│   ├── tts-evaluation.md
│   ├── case-study.md
│   └── adr/
│       ├── README.md
│       ├── 001-port-adapter-pattern.md
│       ├── 002-fsm-transition-table.md
│       ├── 003-mock-first-strategy.md
│       ├── 004-tts-vendor-selection.md
│       ├── 005-websocket-vs-sse.md
│       ├── 006-event-store-design.md
│       ├── 007-speech-interruption-policy.md
│       └── 008-out-of-scope-decisions.md
├── packages/
│   ├── core/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── server.ts
│   │   │   ├── transcript/
│   │   │   │   ├── TranscriptSource.ts
│   │   │   │   ├── createTranscriptSource.ts
│   │   │   │   ├── adapters/
│   │   │   │   │   └── LiaSdkTranscriptSource.ts
│   │   │   │   ├── TranscriptNormalizer.ts
│   │   │   │   ├── TranscriptHub.ts
│   │   │   │   └── MockScenarioSource.ts
│   │   │   ├── trigger/
│   │   │   │   ├── triggers.config.ts
│   │   │   │   ├── fuzzy.ts
│   │   │   │   └── TriggerDetector.ts
│   │   │   ├── heuristic/
│   │   │   │   └── HeuristicEngine.ts
│   │   │   ├── events/
│   │   │   │   ├── domain-events.ts
│   │   │   │   └── EventStore.ts
│   │   │   ├── time/
│   │   │   │   └── Clock.ts
│   │   │   ├── state/
│   │   │   │   ├── types.ts
│   │   │   │   ├── transitions.ts
│   │   │   │   └── StateOrchestrator.ts
│   │   │   ├── tts/
│   │   │   │   ├── TTSService.ts
│   │   │   │   ├── MockTTSAdapter.ts
│   │   │   │   ├── MeetingIntroTemplate.ts
│   │   │   │   └── ElevenLabsAdapter.ts
│   │   │   ├── ws/
│   │   │   │   └── AvatarBridge.ts
│   │   │   └── logging/
│   │   │       └── logger.ts
│   │   └── tests/
│   │       ├── events/event-store.test.ts
│   │       ├── time/clock.test.ts
│   │       ├── transcript/normalizer.test.ts
│   │       ├── transcript/hub.test.ts
│   │       ├── trigger/trigger-detector.test.ts
│   │       ├── state/state-orchestrator.test.ts
│   │       ├── tts/tts-service.test.ts
│   │       ├── ws/avatar-bridge.test.ts
│   │       ├── heuristic/heuristic-engine.test.ts
│   │       ├── integration/e2e-flow.test.ts
│   │       └── snapshot/timeline.snapshot.test.ts
│   ├── ui/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   ├── index.html
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── App.tsx
│   │   │   ├── components/
│   │   │   │   ├── Avatar.tsx
│   │   │   │   ├── StateBadge.tsx
│   │   │   │   ├── ScenarioSelector.tsx
│   │   │   │   ├── EventLog.tsx
│   │   │   │   └── NoteList.tsx
│   │   │   ├── assets/
│   │   │   │   └── lottie/
│   │   │   │       ├── listening.json
│   │   │   │       ├── speaking.json
│   │   │   │       ├── thinking.json
│   │   │   │       └── note-taking.json
│   │   │   └── hooks/
│   │   │       └── useAvatarSocket.ts
│   │   └── src/__tests__/app.test.tsx
│   └── scenarios/
│       ├── package.json
│       ├── types.ts
│       ├── schema.json
│       ├── 01-happy-path.json
│       ├── 02-no-trigger.json
│       ├── 03-late-trigger.json
│       ├── 04-question-to-lia.json
│       ├── 05-decision-made.json
│       ├── 06-edge-tts-fail.json
│       ├── 07-fuzzy-trigger.json
│       └── 08-rapid-triggers.json
```

---

### Task 1: Bootstrap Monorepo and Tooling

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `vitest.workspace.ts`, `.gitignore`
- Create: `packages/core/package.json`, `packages/core/tsconfig.json`
- Create: `packages/ui/package.json`, `packages/ui/tsconfig.json`, `packages/ui/vite.config.ts`
- Create: `packages/scenarios/package.json`, `packages/scenarios/types.ts`
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Add root workspace manifest**

```json
{
  "name": "lia-voice-avatar",
  "private": true,
  "workspaces": ["packages/*"],
  "scripts": {
    "lint": "npm run -ws lint",
    "typecheck": "npm run -ws typecheck",
    "test:unit": "vitest run --project unit",
    "test:integration": "vitest run --project integration",
    "test:scenario": "vitest run --project scenario",
    "test:snapshot": "vitest run --project snapshot",
    "test": "npm run test:unit && npm run test:integration && npm run test:scenario && npm run test:snapshot",
    "ci": "npm run lint && npm run typecheck && npm run test",
    "dev:core": "npm run -w packages/core dev",
    "dev:ui": "npm run -w packages/ui dev"
  },
  "devDependencies": {
    "typescript": "^5.6.3",
    "vitest": "^2.1.3"
  }
}
```

- [ ] **Step 2: Add Vitest workspace config**

```ts
import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  {
    test: {
      name: "unit",
      include: ["packages/core/tests/**/*.test.ts", "packages/ui/src/__tests__/**/*.test.tsx"],
      exclude: ["**/integration/**", "**/snapshot/**"],
    },
  },
  {
    test: {
      name: "integration",
      include: ["packages/core/tests/integration/**/*.test.ts"],
    },
  },
  {
    test: {
      name: "scenario",
      include: ["packages/core/tests/scenario/**/*.test.ts"],
    },
  },
  {
    test: {
      name: "snapshot",
      include: ["packages/core/tests/snapshot/**/*.test.ts"],
    },
  },
]);
```

- [ ] **Step 3: Add base TypeScript config**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "outDir": "dist"
  }
}
```

- [ ] **Step 4: Add `packages/core/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src/**/*.ts"],
  "exclude": ["tests"]
}
```

- [ ] **Step 5: Add `packages/core/package.json` with dependencies**

```json
{
  "name": "@lia/core",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "dist/server.js",
  "scripts": {
    "build": "tsc",
    "dev": "tsx watch src/server.ts",
    "lint": "tsc --noEmit",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "pino": "^9.5.0",
    "ws": "^8.18.0"
  },
  "devDependencies": {
    "@types/ws": "^8.5.13",
    "tsx": "^4.19.0"
  }
}
```

- [ ] **Step 6: Add `packages/ui/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "rootDir": "src",
    "outDir": "dist",
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  },
  "include": ["src/**/*.ts", "src/**/*.tsx"]
}
```

- [ ] **Step 7: Add `packages/ui/package.json` with dependencies**

```json
{
  "name": "@lia/ui",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "tsc --noEmit",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "lottie-react": "^2.4.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/react": "^16.1.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "jsdom": "^25.0.1",
    "vite": "^6.0.0"
  }
}
```

- [ ] **Step 8: Add `packages/ui/vite.config.ts`**

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
```

- [ ] **Step 9: Add `packages/scenarios/package.json` and `types.ts`**

```json
{
  "name": "@lia/scenarios",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "lint": "echo ok",
    "typecheck": "echo ok"
  }
}
```

```ts
export type ScenarioEvent = {
  t: number;
  type: "transcript";
  payload: {
    speaker: string;
    text: string;
    segmentId: string;
  };
};

export type Scenario = {
  name: string;
  description: string;
  expectedOutcome: string;
  tags: string[];
  events: ScenarioEvent[];
};
```

- [ ] **Step 10: Add CI workflow**

```yaml
name: ci
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test:unit
      - run: npm run test:integration
      - run: npm run test:scenario
      - run: npm run test:snapshot
```

- [ ] **Step 11: Add `.gitignore`**

```
node_modules/
dist/
*.tsbuildinfo
.env
```

- [ ] **Step 12: Run install and verify scaffold**

Run: `npm install && npm run typecheck`
Expected: exit code 0.

- [ ] **Step 13: Commit**

```bash
git add .
git commit -m "chore: bootstrap monorepo with vitest workspace, vite, and ci"
```

---

### Task 2: Define Domain Event Taxonomy with Tracing and EventStore

**Files:**
- Create: `packages/core/src/events/domain-events.ts`
- Create: `packages/core/src/events/EventStore.ts`
- Create: `docs/event-taxonomy.md`
- Test: `packages/core/tests/events/event-store.test.ts`

- [ ] **Step 1: Write failing EventStore tests**

```ts
import { describe, expect, it } from "vitest";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("EventStore", () => {
  it("appends, filters, serializes, and restores events", () => {
    const store = new EventStore(new SystemClock());
    store.append({
      eventId: "e1", correlationId: "c1", ts: 1,
      type: "TranscriptReceived",
      payload: { speaker: "ali", text: "merhaba", segmentId: "s1" },
    });
    store.append({
      eventId: "e2", correlationId: "c1", causationId: "e1", ts: 2,
      type: "TriggerMatched",
      payload: { phrase: "merhaba", matchedText: "merhaba", confidence: 1, strategy: "exact" },
    });

    const json = store.toJSON();
    const clone = new EventStore(new SystemClock());
    clone.load(JSON.parse(json));

    expect(store.all()).toHaveLength(2);
    expect(store.byType("TriggerMatched")).toHaveLength(1);
    expect(clone.all()[0].eventId).toBe("e1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:unit -- packages/core/tests/events/event-store.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement base event type and taxonomy**

```ts
export type BaseEvent = {
  eventId: string;
  correlationId: string;
  causationId?: string;
  ts: number;
};

export type TranscriptReceived = BaseEvent & {
  type: "TranscriptReceived";
  payload: { speaker: string; text: string; segmentId: string };
};

export type TriggerMatched = BaseEvent & {
  type: "TriggerMatched";
  payload: {
    phrase: string;
    matchedText: string;
    confidence: number;
    strategy: "exact" | "fuzzy";
  };
};

export type StateTransitioned = BaseEvent & {
  type: "StateTransitioned";
  payload: { from: string; to: string; reason: string };
};

export type StateTransitionRejected = BaseEvent & {
  type: "StateTransitionRejected";
  payload: { attempted: string; currentState: string; reason: string };
};

export type TTSStarted = BaseEvent & {
  type: "TTSStarted";
  payload: { text: string; requestId: string };
};

export type TTSEnded = BaseEvent & {
  type: "TTSEnded";
  payload: { requestId: string; durationMs: number };
};

export type NoteTaken = BaseEvent & {
  type: "NOTE_TAKEN";
  payload: { rawText: string; sourceSegmentId: string };
};

export type WSDisconnected = BaseEvent & {
  type: "WSDisconnected";
  payload: { clientId: string; reason: string };
};

export type DomainEvent =
  | TranscriptReceived
  | TriggerMatched
  | StateTransitioned
  | StateTransitionRejected
  | TTSStarted
  | TTSEnded
  | NoteTaken
  | WSDisconnected;
```

- [ ] **Step 4: Implement EventStore persistence helpers**

```ts
import type { Clock } from "../time/Clock";
import type { DomainEvent } from "./domain-events";

export class EventStore {
  private events: DomainEvent[] = [];

  constructor(private readonly clock: Clock) {}

  append(event: DomainEvent): void {
    this.events.push(event);
  }

  appendWithTs(event: Omit<DomainEvent, "ts">): void {
    this.append({ ...event, ts: this.clock.now() } as DomainEvent);
  }

  all(): DomainEvent[] {
    return [...this.events];
  }

  byType<T extends DomainEvent["type"]>(type: T): Extract<DomainEvent, { type: T }>[] {
    return this.events.filter((e): e is Extract<DomainEvent, { type: T }> => e.type === type);
  }

  toJSON(): string {
    return JSON.stringify(this.events);
  }

  load(events: DomainEvent[]): void {
    this.events = [...events];
  }

  clear(): void {
    this.events = [];
  }
}
```

- [ ] **Step 5: Write event taxonomy doc**

```md
# Domain Event Taxonomy

## Base Fields

| Field | Purpose |
|---|---|
| eventId | Per-event UUID |
| correlationId | Root trace across Trigger → TTS → State chain |
| causationId | Direct parent event |
| ts | Event timestamp |

## Events

| Event | Producer | Consumers |
|---|---|---|
| TranscriptReceived | TranscriptHub | TriggerDetector, HeuristicEngine, EventLog UI |
| TriggerMatched | TriggerDetector | StateOrchestrator, EventLog UI |
| StateTransitioned | StateOrchestrator | AvatarBridge, EventLog UI, snapshots |
| StateTransitionRejected | StateOrchestrator | Logger, EventLog UI |
| TTSStarted | TTSService | StateOrchestrator, AvatarBridge |
| TTSEnded | TTSService | StateOrchestrator, AvatarBridge |
| NOTE_TAKEN | Heuristic/Note pipeline | NoteList UI, EventLog UI |
| WSDisconnected | AvatarBridge | Logger, EventLog UI |
```

- [ ] **Step 6: Run tests**

Run: `npm run test:unit -- packages/core/tests/events/event-store.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/core/src/events packages/core/tests/events docs/event-taxonomy.md
git commit -m "feat: event taxonomy with tracing ids and persistent event store"
```

---

### Task 3: Add Time Control Abstraction

**Files:**
- Create: `packages/core/src/time/Clock.ts`
- Test: `packages/core/tests/time/clock.test.ts`

- [ ] **Step 1: Write failing clock tests**

```ts
import { describe, expect, it, vi } from "vitest";
import { SystemClock } from "../../src/time/Clock";

describe("SystemClock", () => {
  it("returns deterministic time with fake timers", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const clock = new SystemClock();
    expect(clock.now()).toBe(new Date("2026-01-01T00:00:00Z").getTime());
    vi.useRealTimers();
  });

  it("supports deterministic timeout advancing", () => {
    vi.useFakeTimers();
    const clock = new SystemClock();
    let fired = false;
    clock.setTimeout(() => { fired = true; }, 1000);
    vi.advanceTimersByTime(999);
    expect(fired).toBe(false);
    vi.advanceTimersByTime(1);
    expect(fired).toBe(true);
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/time/clock.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Clock abstraction**

```ts
export interface Clock {
  now(): number;
  setTimeout(fn: () => void, ms: number): ReturnType<typeof globalThis.setTimeout>;
  clearTimeout(id: ReturnType<typeof globalThis.setTimeout>): void;
}

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }

  setTimeout(fn: () => void, ms: number) {
    return globalThis.setTimeout(fn, ms);
  }

  clearTimeout(id: ReturnType<typeof globalThis.setTimeout>): void {
    globalThis.clearTimeout(id);
  }
}
```

- [ ] **Step 4: Run tests**

Run: `npm run test:unit -- packages/core/tests/time/clock.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/time packages/core/tests/time
git commit -m "feat: add clock abstraction for deterministic testing"
```

---

### Task 4: Transcript Sources, Normalizer, and Hub

**Files:**
- Create: `packages/core/src/transcript/TranscriptSource.ts`
- Create: `packages/core/src/transcript/adapters/LiaSdkTranscriptSource.ts`
- Create: `packages/core/src/transcript/createTranscriptSource.ts`
- Create: `packages/core/src/transcript/TranscriptNormalizer.ts`
- Create: `packages/core/src/transcript/TranscriptHub.ts`
- Create: `packages/core/src/transcript/MockScenarioSource.ts`
- Test: `packages/core/tests/transcript/normalizer.test.ts`
- Test: `packages/core/tests/transcript/hub.test.ts`

- [ ] **Step 1: Write failing normalizer tests**

```ts
import { describe, expect, it } from "vitest";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";

describe("TranscriptNormalizer", () => {
  it("normalizes speaker and text with Turkish locale", () => {
    const norm = new TranscriptNormalizer();
    const result = norm.normalize({ speaker: " İBRAHİM ", text: " Toplantıya BAŞLIYORUZ! ", segmentId: "1" });
    expect(result?.speaker).toBe("ibrahim");
    expect(result?.text).toBe("toplantıya başlıyoruz");
  });

  it("deduplicates by segmentId", () => {
    const norm = new TranscriptNormalizer();
    norm.normalize({ speaker: "a", text: "x", segmentId: "1" });
    const dup = norm.normalize({ speaker: "a", text: "x", segmentId: "1" });
    expect(dup).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/transcript/normalizer.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement TranscriptSource interface**

```ts
export type TranscriptSegment = {
  speaker: string;
  text: string;
  segmentId: string;
};

export interface TranscriptSource {
  start(onSegment: (s: TranscriptSegment) => void): Promise<void>;
  stop(): Promise<void>;
}
```

- [ ] **Step 4: Implement TranscriptNormalizer as a class**

```ts
import type { TranscriptSegment } from "./TranscriptSource";

export class TranscriptNormalizer {
  private readonly seenIds = new Set<string>();

  normalize(input: TranscriptSegment): TranscriptSegment | null {
    if (this.seenIds.has(input.segmentId)) return null;
    this.seenIds.add(input.segmentId);

    const speaker = input.speaker.trim().toLocaleLowerCase("tr-TR");
    const text = input.text
      .trim()
      .toLocaleLowerCase("tr-TR")
      .replace(/[!?.,;:]+/g, "")
      .replace(/\s+/g, " ");

    return { speaker, text, segmentId: input.segmentId };
  }

  reset(): void {
    this.seenIds.clear();
  }
}
```

- [ ] **Step 5: Implement TranscriptHub**

```ts
import { randomUUID } from "node:crypto";
import type { EventStore } from "../events/EventStore";
import type { TranscriptSegment } from "./TranscriptSource";
import type { TranscriptNormalizer } from "./TranscriptNormalizer";

export class TranscriptHub {
  constructor(
    private readonly normalizer: TranscriptNormalizer,
    private readonly store: EventStore,
    private readonly onNormalized: (segment: TranscriptSegment) => void
  ) {}

  ingest(segment: TranscriptSegment): void {
    const normalized = this.normalizer.normalize(segment);
    if (!normalized) return;

    this.store.appendWithTs({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "TranscriptReceived",
      payload: normalized,
    } as any);

    this.onNormalized(normalized);
  }
}
```

- [ ] **Step 6: Implement MockScenarioSource**

```ts
import type { Clock } from "../time/Clock";
import type { TranscriptSegment, TranscriptSource } from "./TranscriptSource";
import type { ScenarioEvent } from "@lia/scenarios/types";

export class MockScenarioSource implements TranscriptSource {
  private timers: ReturnType<typeof globalThis.setTimeout>[] = [];

  constructor(
    private readonly clock: Clock,
    private readonly events: ScenarioEvent[]
  ) {}

  async start(onSegment: (s: TranscriptSegment) => void): Promise<void> {
    for (const event of this.events) {
      const id = this.clock.setTimeout(() => onSegment(event.payload), event.t);
      this.timers.push(id);
    }
  }

  async stop(): Promise<void> {
    this.timers.forEach((t) => this.clock.clearTimeout(t));
    this.timers = [];
  }
}
```

- [ ] **Step 7: Add LIA SDK adapter skeleton and runtime source factory**

```ts
// packages/core/src/transcript/adapters/LiaSdkTranscriptSource.ts
import type { TranscriptSegment, TranscriptSource } from "../TranscriptSource";

export class LiaSdkTranscriptSource implements TranscriptSource {
  async start(_onSegment: (s: TranscriptSegment) => void): Promise<void> {
    throw new Error("LIA SDK adapter is a handoff skeleton. Integrate real SDK in production.");
  }

  async stop(): Promise<void> {
    // no-op in skeleton
  }
}
```

```ts
// packages/core/src/transcript/createTranscriptSource.ts
import type { TranscriptSource } from "./TranscriptSource";
import { MockScenarioSource } from "./MockScenarioSource";
import { LiaSdkTranscriptSource } from "./adapters/LiaSdkTranscriptSource";
import type { ScenarioEvent } from "@lia/scenarios/types";
import type { Clock } from "../time/Clock";

export function createTranscriptSource(clock: Clock, events: ScenarioEvent[]): TranscriptSource {
  const source = process.env.TRANSCRIPT_SOURCE ?? "mock-scenario";
  return source === "lia-sdk"
    ? new LiaSdkTranscriptSource()
    : new MockScenarioSource(clock, events);
}
```

- [ ] **Step 8: Write hub test**

```ts
import { describe, expect, it } from "vitest";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("TranscriptHub", () => {
  it("normalizes, stores event, and calls callback", () => {
    const store = new EventStore(new SystemClock());
    const received: any[] = [];
    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (s) => received.push(s));

    hub.ingest({ speaker: "Ali", text: "Merhaba!", segmentId: "1" });

    expect(store.byType("TranscriptReceived")).toHaveLength(1);
    expect(received[0].text).toBe("merhaba");
  });

  it("deduplicates repeated segmentId", () => {
    const store = new EventStore(new SystemClock());
    const hub = new TranscriptHub(new TranscriptNormalizer(), store, () => {});

    hub.ingest({ speaker: "A", text: "x", segmentId: "1" });
    hub.ingest({ speaker: "A", text: "x", segmentId: "1" });

    expect(store.byType("TranscriptReceived")).toHaveLength(1);
  });
});
```

- [ ] **Step 9: Run transcript tests**

Run: `npm run test:unit -- packages/core/tests/transcript`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add packages/core/src/transcript packages/core/tests/transcript
git commit -m "feat: transcript source, class-based normalizer, and hub pipeline"
```

---

### Task 5: Trigger Detector with Confidence and Fuzzy Matching

**Files:**
- Create: `packages/core/src/trigger/triggers.config.ts`
- Create: `packages/core/src/trigger/fuzzy.ts`
- Create: `packages/core/src/trigger/TriggerDetector.ts`
- Test: `packages/core/tests/trigger/trigger-detector.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it } from "vitest";
import { detectTrigger } from "../../src/trigger/TriggerDetector";

describe("TriggerDetector", () => {
  it("exact match returns confidence 1", () => {
    const r = detectTrigger("toplantıya başlıyoruz");
    expect(r).toEqual({ matched: true, phrase: "toplantıya başlıyoruz", confidence: 1, strategy: "exact" });
  });

  it("fuzzy match returns confidence > 0.75", () => {
    const r = detectTrigger("toplantiya basliyalim");
    expect(r.matched).toBe(true);
    expect(r.strategy).toBe("fuzzy");
    expect(r.confidence).toBeGreaterThan(0.75);
  });

  it("no match returns matched false", () => {
    const r = detectTrigger("bugün hava güzel");
    expect(r.matched).toBe(false);
    expect(r.confidence).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/trigger/trigger-detector.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement trigger config**

```ts
export const TRIGGERS: string[] = [
  "toplantıya başlıyoruz",
  "hadi başlayalım",
  "toplantı başlasın",
  "meeting started",
  "let's start",
  "let's begin",
];
```

- [ ] **Step 4: Implement fuzzy scoring utility**

```ts
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= a.length; i++) matrix[i] = [i];
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

export function similarityRatio(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLen;
}

export function bestFuzzyScore(text: string, phrases: string[]): { phrase: string; score: number } {
  let best = { phrase: "", score: 0 };
  for (const phrase of phrases) {
    const score = similarityRatio(text, phrase);
    if (score > best.score) best = { phrase, score };
  }
  return best;
}
```

- [ ] **Step 5: Implement TriggerDetector**

```ts
import { TRIGGERS } from "./triggers.config";
import { bestFuzzyScore } from "./fuzzy";

export type TriggerResult = {
  matched: boolean;
  phrase: string | null;
  confidence: number;
  strategy: "none" | "exact" | "fuzzy";
};

const FUZZY_THRESHOLD = 0.78;

export function detectTrigger(text: string): TriggerResult {
  const cleaned = text.toLocaleLowerCase("tr-TR").trim();

  for (const phrase of TRIGGERS) {
    if (cleaned.includes(phrase)) {
      return { matched: true, phrase, confidence: 1, strategy: "exact" };
    }
  }

  const best = bestFuzzyScore(cleaned, TRIGGERS);
  if (best.score >= FUZZY_THRESHOLD) {
    return { matched: true, phrase: best.phrase, confidence: best.score, strategy: "fuzzy" };
  }

  return { matched: false, phrase: null, confidence: 0, strategy: "none" };
}
```

- [ ] **Step 6: Run tests**

Run: `npm run test:unit -- packages/core/tests/trigger/trigger-detector.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/core/src/trigger packages/core/tests/trigger
git commit -m "feat: trigger detector with fuzzy matching and confidence scoring"
```

---

### Task 6: Declarative FSM with Concurrency Policy and Rejection Events

**Files:**
- Create: `packages/core/src/state/types.ts`
- Create: `packages/core/src/state/transitions.ts`
- Create: `packages/core/src/state/StateOrchestrator.ts`
- Test: `packages/core/tests/state/state-orchestrator.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it } from "vitest";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("StateOrchestrator", () => {
  function createOrchestrator() {
    const store = new EventStore(new SystemClock());
    const sm = new StateOrchestrator(store);
    return { sm, store };
  }

  it("starts in IDLE", () => {
    const { sm } = createOrchestrator();
    expect(sm.getState()).toBe("IDLE");
  });

  it("transitions IDLE -> SPEAKING on TriggerMatched", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    expect(sm.getState()).toBe("SPEAKING");
  });

  it("rejects ThinkingDetected while SPEAKING and logs rejection", () => {
    const { sm, store } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("ThinkingDetected");
    expect(sm.getState()).toBe("SPEAKING");
    expect(store.byType("StateTransitionRejected")).toHaveLength(1);
  });

  it("transitions SPEAKING -> LISTENING on TTSEnded", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    expect(sm.getState()).toBe("LISTENING");
  });

  it("transitions LISTENING -> THINKING on ThinkingDetected", () => {
    const { sm } = createOrchestrator();
    sm.dispatch("TriggerMatched");
    sm.dispatch("TTSEnded");
    sm.dispatch("ThinkingDetected");
    expect(sm.getState()).toBe("THINKING");
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/state/state-orchestrator.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement state types and context**

```ts
export type State = "IDLE" | "LISTENING" | "THINKING" | "SPEAKING" | "NOTE_TAKING";

export type Signal =
  | "TriggerMatched"
  | "TTSStarted"
  | "TTSEnded"
  | "ThinkingDetected"
  | "NoteTakingDetected"
  | "ThinkingTimeout"
  | "NoteTakingTimeout"
  | "Reset";

export type Context = {
  currentState: State;
  lastTriggerTs: number | null;
  sessionTriggered: boolean;
  cooldownMs: number;
};

export type StateTransitionDef = {
  from: State;
  signal: Signal;
  to: State;
  guard?: (ctx: Context) => boolean;
};
```

- [ ] **Step 4: Implement transition table**

```ts
import type { StateTransitionDef } from "./types";

export const TRANSITIONS: StateTransitionDef[] = [
  { from: "IDLE", signal: "TriggerMatched", to: "SPEAKING" },
  {
    from: "LISTENING",
    signal: "TriggerMatched",
    to: "SPEAKING",
    guard: (ctx) => !ctx.sessionTriggered,
  },
  { from: "LISTENING", signal: "ThinkingDetected", to: "THINKING" },
  { from: "LISTENING", signal: "NoteTakingDetected", to: "NOTE_TAKING" },
  { from: "THINKING", signal: "TTSStarted", to: "SPEAKING" },
  { from: "THINKING", signal: "ThinkingTimeout", to: "LISTENING" },
  { from: "SPEAKING", signal: "TTSEnded", to: "LISTENING" },
  { from: "NOTE_TAKING", signal: "NoteTakingTimeout", to: "LISTENING" },
];
```

- [ ] **Step 5: Implement StateOrchestrator with rejection logging**

```ts
import { randomUUID } from "node:crypto";
import type { EventStore } from "../events/EventStore";
import type { Context, Signal, State } from "./types";
import { TRANSITIONS } from "./transitions";

export class StateOrchestrator {
  private ctx: Context = {
    currentState: "IDLE",
    lastTriggerTs: null,
    sessionTriggered: false,
    cooldownMs: 30_000,
  };

  constructor(private readonly store: EventStore) {}

  getState(): State {
    return this.ctx.currentState;
  }

  dispatch(signal: Signal): void {
    const transition = TRANSITIONS.find(
      (t) => t.from === this.ctx.currentState && t.signal === signal
    );

    if (!transition || (transition.guard && !transition.guard(this.ctx))) {
      this.store.appendWithTs({
        eventId: randomUUID(),
        correlationId: randomUUID(),
        type: "StateTransitionRejected",
        payload: {
          attempted: signal,
          currentState: this.ctx.currentState,
          reason: transition ? "guard failed" : "no matching transition",
        },
      } as any);
      return;
    }

    const from = this.ctx.currentState;
    this.ctx.currentState = transition.to;

    if (signal === "TriggerMatched") {
      this.ctx.sessionTriggered = true;
      this.ctx.lastTriggerTs = Date.now();
    }

    this.store.appendWithTs({
      eventId: randomUUID(),
      correlationId: randomUUID(),
      type: "StateTransitioned",
      payload: { from, to: transition.to, reason: signal },
    } as any);
  }
}
```

- [ ] **Step 6: Add concurrency matrix to docs**

```md
| Incoming Signal | Current State | Action |
|---|---|---|
| ThinkingDetected | SPEAKING | reject and log StateTransitionRejected |
| NoteTakingDetected | SPEAKING | reject and log StateTransitionRejected |
| TriggerMatched | SPEAKING | reject and log StateTransitionRejected |
| TTSEnded | SPEAKING | LISTENING |
```

- [ ] **Step 7: Run tests**

Run: `npm run test:unit -- packages/core/tests/state/state-orchestrator.test.ts`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add packages/core/src/state packages/core/tests/state docs/state-machine.md
git commit -m "feat: declarative fsm with concurrency policy and rejection events"
```

---

### Task 7: TTS Service with Adapters and InterruptPolicy ADR

**Files:**
- Create: `packages/core/src/tts/TTSService.ts`
- Create: `packages/core/src/tts/MockTTSAdapter.ts`
- Create: `packages/core/src/tts/ElevenLabsAdapter.ts`
- Create: `packages/core/src/tts/MeetingIntroTemplate.ts`
- Test: `packages/core/tests/tts/tts-service.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it, vi } from "vitest";
import { TTSService } from "../../src/tts/TTSService";
import { MockTTSAdapter } from "../../src/tts/MockTTSAdapter";

describe("TTSService", () => {
  it("emits start and end events", async () => {
    vi.useFakeTimers();
    const tts = new TTSService(new MockTTSAdapter());
    const events: string[] = [];
    tts.on("start", () => events.push("start"));
    tts.on("end", () => events.push("end"));

    const promise = tts.speak("Merhaba");
    await vi.runAllTimersAsync();
    await promise;

    expect(events).toEqual(["start", "end"]);
    vi.useRealTimers();
  });

  it("drops new speak while already speaking", async () => {
    vi.useFakeTimers();
    const tts = new TTSService(new MockTTSAdapter());
    let startCount = 0;
    tts.on("start", () => startCount++);

    const p1 = tts.speak("First");
    const p2 = tts.speak("Second");
    await vi.runAllTimersAsync();
    await p1;
    await p2;

    expect(startCount).toBe(1);
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/tts/tts-service.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement TTS adapter and service**

```ts
import { EventEmitter } from "node:events";

export interface TTSAdapter {
  synthesize(text: string): Promise<{ requestId: string; durationMs: number }>;
}

export enum InterruptPolicy {
  DROP = "DROP",
  QUEUE = "QUEUE",
  INTERRUPT = "INTERRUPT",
}

export class TTSService extends EventEmitter {
  private speaking = false;
  private readonly policy = InterruptPolicy.DROP;

  constructor(private readonly adapter: TTSAdapter) {
    super();
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  async speak(text: string): Promise<void> {
    if (this.speaking && this.policy === InterruptPolicy.DROP) return;

    this.speaking = true;
    const requestId = crypto.randomUUID();
    this.emit("start", { text, requestId });

    try {
      const result = await this.adapter.synthesize(text);
      this.emit("end", { requestId: result.requestId, durationMs: result.durationMs });
    } finally {
      this.speaking = false;
    }
  }
}
```

- [ ] **Step 4: Implement MockTTSAdapter**

```ts
import type { TTSAdapter } from "./TTSService";

export class MockTTSAdapter implements TTSAdapter {
  async synthesize(text: string): Promise<{ requestId: string; durationMs: number }> {
    const durationMs = Math.max(500, text.length * 60);
    await new Promise((resolve) => setTimeout(resolve, durationMs));
    return { requestId: crypto.randomUUID(), durationMs };
  }
}
```

- [ ] **Step 5: Implement ElevenLabs adapter skeleton**

```ts
import type { TTSAdapter } from "./TTSService";

export class ElevenLabsAdapter implements TTSAdapter {
  constructor(private readonly apiKey = process.env.ELEVENLABS_API_KEY ?? "") {}

  async synthesize(text: string): Promise<{ requestId: string; durationMs: number }> {
    if (!this.apiKey) throw new Error("ELEVENLABS_API_KEY not configured");

    const requestId = crypto.randomUUID();
    const start = Date.now();

    const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/default/stream", {
      method: "POST",
      headers: {
        "xi-api-key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });

    if (!response.ok) throw new Error(`ElevenLabs API error: ${response.status}`);

    await response.arrayBuffer();
    return { requestId, durationMs: Date.now() - start };
  }
}
```

- [ ] **Step 6: Add dynamic intro text template with meeting topic**

```ts
export function buildMeetingIntro(topic: string): string {
  const normalizedTopic = topic.trim() || "genel gündem";
  return `Merhaba, ben LIA. Bu toplantının konusu ${normalizedTopic}. Konuşmaları dinleyip notlar alacağım, kararları ve aksiyon maddelerini takip edeceğim.`;
}
```

- [ ] **Step 7: Document InterruptPolicy in ADR-007**

```md
# ADR-007: Speech Interruption Policy

## Status: Accepted

## Decision
Use DROP policy for prototype TTS: if a speak request arrives while speech is active, ignore it.

## Alternatives Considered
- QUEUE: adds state and ordering complexity
- INTERRUPT: requires abortable synthesis and barge-in support

## Consequences
- Predictable behavior for demo
- No zombie event handling in prototype
- Rejection is visible through state/event logs
```

- [ ] **Step 8: Run tests**

Run: `npm run test:unit -- packages/core/tests/tts/tts-service.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add packages/core/src/tts packages/core/tests/tts docs/adr/007-speech-interruption-policy.md
git commit -m "feat: tts service with drop policy, mock adapter, and elevenlabs skeleton"
```

---

### Task 8: Structured Logging and WebSocket Bridge

**Files:**
- Create: `packages/core/src/logging/logger.ts`
- Create: `packages/core/src/ws/AvatarBridge.ts`
- Test: `packages/core/tests/ws/avatar-bridge.test.ts`

- [ ] **Step 1: Write real WebSocket broadcast test**

```ts
import { describe, expect, it, afterEach } from "vitest";
import { WebSocketServer, WebSocket } from "ws";
import { AvatarBridge } from "../../src/ws/AvatarBridge";
import { EventStore } from "../../src/events/EventStore";
import { SystemClock } from "../../src/time/Clock";

describe("AvatarBridge", () => {
  let wss: WebSocketServer;

  afterEach(() => {
    wss?.close();
  });

  it("broadcasts versioned state change to connected client", async () => {
    wss = new WebSocketServer({ port: 0 });
    const port = (wss.address() as any).port;
    const store = new EventStore(new SystemClock());
    const bridge = new AvatarBridge(wss, store);

    const client = new WebSocket(`ws://localhost:${port}`);
    await new Promise((r) => client.on("open", r));

    const received: any[] = [];
    client.on("message", (data) => received.push(JSON.parse(data.toString())));

    bridge.broadcastState("SPEAKING");
    await new Promise((r) => setTimeout(r, 50));

    expect(received[0]).toMatchObject({
      v: 1,
      type: "STATE_CHANGE",
      payload: { state: "SPEAKING" },
    });
    expect(received[0].ts).toBeTypeOf("number");

    client.close();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:integration -- packages/core/tests/ws/avatar-bridge.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Pino logger**

```ts
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
});
```

- [ ] **Step 4: Implement AvatarBridge with versioned protocol**

```ts
import type { WebSocketServer } from "ws";
import type { EventStore } from "../events/EventStore";
import { logger } from "../logging/logger";
import { randomUUID } from "node:crypto";

const PROTOCOL_VERSION = 1;

export class AvatarBridge {
  constructor(
    private readonly wss: WebSocketServer,
    private readonly store: EventStore
  ) {
    this.wss.on("connection", (ws) => {
      logger.info("WS client connected");
      ws.on("close", () => {
        this.store.appendWithTs({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "WSDisconnected",
          payload: { clientId: "unknown", reason: "client closed" },
        } as any);
      });
    });
  }

  broadcastState(state: string): void {
    const message = JSON.stringify({
      v: PROTOCOL_VERSION,
      type: "STATE_CHANGE",
      ts: Date.now(),
      payload: { state },
    });

    for (const client of this.wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }
}
```

- [ ] **Step 5: Run integration test**

Run: `npm run test:integration -- packages/core/tests/ws/avatar-bridge.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/logging packages/core/src/ws packages/core/tests/ws
git commit -m "feat: structured logging and versioned websocket avatar bridge"
```

---

### Task 9: Heuristic Engine for THINKING and NOTE_TAKING

**Files:**
- Create: `packages/core/src/heuristic/HeuristicEngine.ts`
- Test: `packages/core/tests/heuristic/heuristic-engine.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it } from "vitest";
import { HeuristicEngine } from "../../src/heuristic/HeuristicEngine";

describe("HeuristicEngine", () => {
  it("detects THINKING when LIA is addressed with a question", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ali", text: "lia bu konuda ne düşünüyorsun", segmentId: "1" });
    expect(signal).toBe("ThinkingDetected");
  });

  it("detects NOTE_TAKING on decision keywords", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ayse", text: "tamam kararlaştırdık bunu yapacağız", segmentId: "2" });
    expect(signal).toBe("NoteTakingDetected");
  });

  it("returns null for neutral speech", () => {
    const engine = new HeuristicEngine();
    const signal = engine.analyze({ speaker: "ali", text: "bugün hava güzel", segmentId: "3" });
    expect(signal).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/core/tests/heuristic/heuristic-engine.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement HeuristicEngine**

```ts
import type { TranscriptSegment } from "../transcript/TranscriptSource";
import type { Signal } from "../state/types";

const THINKING_KEYWORDS = ["lia", "yapay zeka"];
const QUESTION_INDICATORS = ["?", "ne düşünüyorsun", "ne dersin", "nasıl", "ne yapmalıyız"];
const NOTE_TAKING_KEYWORDS = ["kararlaştırdık", "karar verdik", "yapacağız", "aksiyon", "takip edelim", "not alalım"];

export class HeuristicEngine {
  analyze(segment: TranscriptSegment): Signal | null {
    const text = segment.text.toLocaleLowerCase("tr-TR");
    const liaAddressed = THINKING_KEYWORDS.some((kw) => text.includes(kw));
    const hasQuestion = QUESTION_INDICATORS.some((q) => text.includes(q));
    if (liaAddressed && hasQuestion) return "ThinkingDetected";

    const hasDecision = NOTE_TAKING_KEYWORDS.some((kw) => text.includes(kw));
    if (hasDecision) return "NoteTakingDetected";

    return null;
  }
}
```

- [ ] **Step 4: Persist NOTE_TAKEN event when note-taking signal is produced**

When `NoteTakingDetected` is returned, append:

```ts
store.appendWithTs({
  eventId: crypto.randomUUID(),
  correlationId,
  type: "NOTE_TAKEN",
  payload: { rawText: segment.text, sourceSegmentId: segment.segmentId },
});
```

- [ ] **Step 5: Run tests**

Run: `npm run test:unit -- packages/core/tests/heuristic/heuristic-engine.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/heuristic packages/core/tests/heuristic
git commit -m "feat: heuristic engine for thinking and note-taking detection"
```

---

### Task 10: Scenarios Package with Metadata and Meeting Topic

**Files:**
- Create: `packages/scenarios/schema.json`
- Create: `packages/scenarios/01-happy-path.json` through `08-rapid-triggers.json`
- Test: `packages/core/tests/scenario/replay.test.ts`

- [ ] **Step 1: Write failing replay test**

```ts
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SystemClock } from "../../src/time/Clock";
import { EventStore } from "../../src/events/EventStore";
import { MockScenarioSource } from "../../src/transcript/MockScenarioSource";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { detectTrigger } from "../../src/trigger/TriggerDetector";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import scenario from "../../../scenarios/01-happy-path.json";

describe("Scenario Replay: 01-happy-path", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("produces expected state transitions deterministically", async () => {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store);

    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
      const trigger = detectTrigger(seg.text);
      if (trigger.matched) sm.dispatch("TriggerMatched");
    });

    const source = new MockScenarioSource(clock, scenario.events);
    await source.start((seg) => hub.ingest(seg));
    await vi.advanceTimersByTimeAsync(30_000);

    const transitions = store.byType("StateTransitioned");
    expect(transitions.length).toBeGreaterThan(0);
    expect(transitions[0].payload.to).toBe("SPEAKING");
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:scenario -- packages/core/tests/scenario/replay.test.ts`
Expected: FAIL.

- [ ] **Step 3: Add schema with metadata**

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["name", "description", "meetingTopic", "expectedOutcome", "tags", "events"],
  "properties": {
    "name": { "type": "string" },
    "description": { "type": "string" },
    "meetingTopic": { "type": "string" },
    "expectedOutcome": { "type": "string" },
    "tags": { "type": "array", "items": { "type": "string" } },
    "events": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["t", "type", "payload"],
        "properties": {
          "t": { "type": "integer", "minimum": 0 },
          "type": { "const": "transcript" },
          "payload": {
            "type": "object",
            "required": ["speaker", "text", "segmentId"],
            "properties": {
              "speaker": { "type": "string" },
              "text": { "type": "string" },
              "segmentId": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```

- [ ] **Step 4: Create `01-happy-path.json`**

```json
{
  "name": "01-happy-path",
  "description": "Normal toplantı akışı: trigger → karşılama → soru → karar",
  "meetingTopic": "Q3 sprint planı ve aksiyon dağılımı",
  "expectedOutcome": "IDLE → SPEAKING → LISTENING → THINKING → NOTE_TAKING",
  "tags": ["happy-path", "exact-match"],
  "events": [
    { "t": 0, "type": "transcript", "payload": { "speaker": "Ahmet", "text": "Merhaba herkese", "segmentId": "s1" } },
    { "t": 2000, "type": "transcript", "payload": { "speaker": "Ayşe", "text": "Toplantıya başlıyoruz", "segmentId": "s2" } },
    { "t": 8000, "type": "transcript", "payload": { "speaker": "Ahmet", "text": "LIA bu konuda ne düşünüyorsun?", "segmentId": "s3" } },
    { "t": 15000, "type": "transcript", "payload": { "speaker": "Ayşe", "text": "Tamam kararlaştırdık bunu yapacağız", "segmentId": "s4" } }
  ]
}
```

- [ ] **Step 5: Create remaining scenario files**

Create `02-no-trigger.json` through `08-rapid-triggers.json` with appropriate metadata:
- `02-no-trigger.json`: no trigger, expected `IDLE`
- `03-late-trigger.json`: trigger at `t=15000`
- `04-question-to-lia.json`: LIA question after trigger
- `05-decision-made.json`: decision/action keywords
- `06-edge-tts-fail.json`: TTS failure path
- `07-fuzzy-trigger.json`: typo-heavy trigger phrase
- `08-rapid-triggers.json`: repeated triggers to verify cooldown and guard
- All fixtures: include `meetingTopic` field for dynamic intro text.

- [ ] **Step 6: Run scenario tests**

Run: `npm run test:scenario`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/scenarios packages/core/tests/scenario
git commit -m "feat: scenario fixtures with metadata and deterministic replay tests"
```

---

### Task 11: React Demo UI (Lean Scope)

**Files:**
- Create: `packages/ui/index.html`
- Create: `packages/ui/src/main.tsx`
- Create: `packages/ui/src/App.tsx`
- Create: `packages/ui/src/components/Avatar.tsx`
- Create: `packages/ui/src/components/StateBadge.tsx`
- Create: `packages/ui/src/components/ScenarioSelector.tsx`
- Create: `packages/ui/src/components/EventLog.tsx`
- Create: `packages/ui/src/components/NoteList.tsx`
- Create: `packages/ui/src/assets/lottie/listening.json`
- Create: `packages/ui/src/assets/lottie/speaking.json`
- Create: `packages/ui/src/assets/lottie/thinking.json`
- Create: `packages/ui/src/assets/lottie/note-taking.json`
- Create: `packages/ui/src/hooks/useAvatarSocket.ts`
- Test: `packages/ui/src/__tests__/app.test.tsx`

- [ ] **Step 1: Write failing UI test**

```tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../App";

vi.mock("../hooks/useAvatarSocket", () => ({
  useAvatarSocket: () => ({ state: "IDLE", events: [], connected: true }),
}));

describe("App", () => {
  it("renders scenario selector and state badge", () => {
    render(<App />);
    expect(screen.getByText(/Scenario/i)).toBeInTheDocument();
    expect(screen.getByText(/IDLE/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:unit -- packages/ui/src/__tests__/app.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Create `index.html` and `main.tsx`**

```html
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>LIA Avatar Demo</title></head>
<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
```

```tsx
import { createRoot } from "react-dom/client";
import App from "./App";
createRoot(document.getElementById("root")!).render(<App />);
```

- [ ] **Step 4: Implement `useAvatarSocket`**

```tsx
import { useEffect, useRef, useState } from "react";

type WSMessage = { v: number; type: string; ts: number; payload: { state: string } };

export function useAvatarSocket(url = "ws://localhost:8080") {
  const [state, setState] = useState("IDLE");
  const [events, setEvents] = useState<WSMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        setTimeout(connect, 2000);
      };
      ws.onmessage = (e) => {
        const msg: WSMessage = JSON.parse(e.data);
        if (msg.type === "STATE_CHANGE") {
          setState(msg.payload.state);
          setEvents((prev) => [...prev.slice(-49), msg]);
        }
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, [url]);

  return { state, events, connected };
}
```

- [ ] **Step 5: Implement `StateBadge`**

```tsx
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
```

- [ ] **Step 6: Implement `EventLog` (last 50 events)**

```tsx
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
```

- [ ] **Step 7: Implement `NoteList` for NOTE_TAKING output**

```tsx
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
```

- [ ] **Step 8: Implement `ScenarioSelector`**

```tsx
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
```

- [ ] **Step 9: Procure and add Lottie animation assets**

Obtain four compatible `.json` files (license-safe) and place them under:
- `packages/ui/src/assets/lottie/listening.json`
- `packages/ui/src/assets/lottie/speaking.json`
- `packages/ui/src/assets/lottie/thinking.json`
- `packages/ui/src/assets/lottie/note-taking.json`

Acceptance:
- Avatar renders non-empty animation for each state.
- No `animations = {}` placeholder remains.

- [ ] **Step 10: Implement `Avatar` with Lottie crossfade**

```tsx
import { useEffect, useState } from "react";
import Lottie from "lottie-react";
import listeningAnim from "../assets/lottie/listening.json";
import speakingAnim from "../assets/lottie/speaking.json";
import thinkingAnim from "../assets/lottie/thinking.json";
import noteTakingAnim from "../assets/lottie/note-taking.json";

const animations: Record<string, unknown> = {
  LISTENING: listeningAnim,
  SPEAKING: speakingAnim,
  THINKING: thinkingAnim,
  NOTE_TAKING: noteTakingAnim,
  IDLE: listeningAnim,
};

export function Avatar({ state }: { state: string }) {
  const [current, setCurrent] = useState(state);
  const [previous, setPrevious] = useState<string | null>(null);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (state !== current) {
      setPrevious(current);
      setCurrent(state);
      setFading(true);
      const timer = setTimeout(() => setFading(false), 240);
      return () => clearTimeout(timer);
    }
  }, [state]);

  return (
    <div style={{ position: "relative", width: 200, height: 200 }}>
      {previous && fading && (
        <div style={{ position: "absolute", inset: 0, opacity: 0, transition: "opacity 240ms ease" }}>
          <Lottie animationData={animations[previous]} loop />
        </div>
      )}
      <div style={{ position: "absolute", inset: 0 }}>
        <Lottie animationData={animations[current]} loop />
      </div>
    </div>
  );
}
```

- [ ] **Step 11: Wire `App.tsx`**

```tsx
import { useAvatarSocket } from "./hooks/useAvatarSocket";
import { Avatar } from "./components/Avatar";
import { StateBadge } from "./components/StateBadge";
import { ScenarioSelector } from "./components/ScenarioSelector";
import { EventLog } from "./components/EventLog";
import { NoteList } from "./components/NoteList";

export default function App() {
  const { state, events, connected } = useAvatarSocket();

  return (
    <main style={{ padding: 24, maxWidth: 800, margin: "0 auto" }}>
      <h1>LIA Voice Avatar — Demo</h1>
      <div style={{ marginBottom: 8, fontSize: 12, color: connected ? "green" : "red" }}>
        {connected ? "● Connected" : "○ Disconnected"}
      </div>
      <ScenarioSelector onSelect={(s) => console.log("selected:", s)} />
      <div style={{ display: "flex", gap: 32, marginTop: 24 }}>
        <Avatar state={state} />
        <div>
          <StateBadge state={state} />
          <NoteList events={events} />
          <EventLog events={events} />
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 12: Run UI tests**

Run: `npm run test:unit -- packages/ui/src/__tests__/app.test.tsx`
Expected: PASS.

- [ ] **Step 13: Commit**

```bash
git add packages/ui
git commit -m "feat: lean react demo ui with avatar crossfade and event log"
```

---

### Task 12: End-to-End Flow and Snapshot Verification

**Files:**
- Create: `packages/core/src/server.ts`
- Create: `packages/core/tests/integration/e2e-flow.test.ts`
- Create: `packages/core/tests/snapshot/timeline.snapshot.test.ts`

- [ ] **Step 1: Write failing E2E integration test**

```ts
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SystemClock } from "../../src/time/Clock";
import { EventStore } from "../../src/events/EventStore";
import { MockScenarioSource } from "../../src/transcript/MockScenarioSource";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { detectTrigger } from "../../src/trigger/TriggerDetector";
import { HeuristicEngine } from "../../src/heuristic/HeuristicEngine";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import { TTSService } from "../../src/tts/TTSService";
import { MockTTSAdapter } from "../../src/tts/MockTTSAdapter";
import { buildMeetingIntro } from "../../src/tts/MeetingIntroTemplate";
import { randomUUID } from "node:crypto";
import scenario from "../../../scenarios/01-happy-path.json";

describe("E2E Flow", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("full pipeline: trigger → tts → state transitions", async () => {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store);
    const tts = new TTSService(new MockTTSAdapter());
    const heuristic = new HeuristicEngine();

    tts.on("start", () => sm.dispatch("TTSStarted"));
    tts.on("end", () => sm.dispatch("TTSEnded"));

    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
      const trigger = detectTrigger(seg.text);
      if (trigger.matched) {
        sm.dispatch("TriggerMatched");
        tts.speak(buildMeetingIntro(scenario.meetingTopic));
      }

      const signal = heuristic.analyze(seg);
      if (signal) {
        sm.dispatch(signal);
        if (signal === "NoteTakingDetected") {
          store.appendWithTs({
            eventId: randomUUID(),
            correlationId: randomUUID(),
            type: "NOTE_TAKEN",
            payload: { rawText: seg.text, sourceSegmentId: seg.segmentId },
          } as any);
        }
      }
    });

    const source = new MockScenarioSource(clock, scenario.events);
    await source.start((seg) => hub.ingest(seg));
    await vi.advanceTimersByTimeAsync(30_000);

    const transitions = store.byType("StateTransitioned");
    expect(transitions.length).toBeGreaterThanOrEqual(2);
    expect(transitions[0].payload.to).toBe("SPEAKING");
    expect(store.byType("NOTE_TAKEN").length).toBeGreaterThanOrEqual(1);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm run test:integration -- packages/core/tests/integration/e2e-flow.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `server.ts` wiring**

```ts
import { WebSocketServer } from "ws";
import { SystemClock } from "./time/Clock";
import { EventStore } from "./events/EventStore";
import { createTranscriptSource } from "./transcript/createTranscriptSource";
import { TranscriptNormalizer } from "./transcript/TranscriptNormalizer";
import { TranscriptHub } from "./transcript/TranscriptHub";
import { detectTrigger } from "./trigger/TriggerDetector";
import { HeuristicEngine } from "./heuristic/HeuristicEngine";
import { StateOrchestrator } from "./state/StateOrchestrator";
import { TTSService } from "./tts/TTSService";
import { MockTTSAdapter } from "./tts/MockTTSAdapter";
import { ElevenLabsAdapter } from "./tts/ElevenLabsAdapter";
import { buildMeetingIntro } from "./tts/MeetingIntroTemplate";
import { AvatarBridge } from "./ws/AvatarBridge";
import { logger } from "./logging/logger";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT ?? 8080);

export function createServer(scenario: { meetingTopic: string; events: any[] }) {
  const clock = new SystemClock();
  const store = new EventStore(clock);
  const sm = new StateOrchestrator(store);
  const heuristic = new HeuristicEngine();

  const adapter = process.env.ELEVENLABS_API_KEY ? new ElevenLabsAdapter() : new MockTTSAdapter();
  const tts = new TTSService(adapter);

  const wss = new WebSocketServer({ port: PORT });
  const bridge = new AvatarBridge(wss, store);

  tts.on("start", () => sm.dispatch("TTSStarted"));
  tts.on("end", () => {
    sm.dispatch("TTSEnded");
    bridge.broadcastState(sm.getState());
  });

  const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
    const trigger = detectTrigger(seg.text);
    if (trigger.matched) {
      sm.dispatch("TriggerMatched");
      bridge.broadcastState(sm.getState());
      tts.speak(buildMeetingIntro(scenario.meetingTopic));
    }

    const signal = heuristic.analyze(seg);
    if (signal) {
      sm.dispatch(signal);
      if (signal === "NoteTakingDetected") {
        store.appendWithTs({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "NOTE_TAKEN",
          payload: { rawText: seg.text, sourceSegmentId: seg.segmentId },
        } as any);
      }
      bridge.broadcastState(sm.getState());
    }
  });

  const source = createTranscriptSource(clock, scenario.events);

  logger.info({ port: PORT }, "LIA Avatar server started");

  return { wss, source, hub, store, sm };
}
```

- [ ] **Step 4: Add snapshot test using event type timeline only**

```ts
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SystemClock } from "../../src/time/Clock";
import { EventStore } from "../../src/events/EventStore";
import { MockScenarioSource } from "../../src/transcript/MockScenarioSource";
import { TranscriptNormalizer } from "../../src/transcript/TranscriptNormalizer";
import { TranscriptHub } from "../../src/transcript/TranscriptHub";
import { detectTrigger } from "../../src/trigger/TriggerDetector";
import { StateOrchestrator } from "../../src/state/StateOrchestrator";
import scenario from "../../../scenarios/01-happy-path.json";

describe("Timeline Snapshot", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("01-happy-path produces stable event type sequence", async () => {
    const clock = new SystemClock();
    const store = new EventStore(clock);
    const sm = new StateOrchestrator(store);

    const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
      const trigger = detectTrigger(seg.text);
      if (trigger.matched) sm.dispatch("TriggerMatched");
    });

    const source = new MockScenarioSource(clock, scenario.events);
    await source.start((seg) => hub.ingest(seg));
    await vi.advanceTimersByTimeAsync(30_000);

    const timeline = store.all().map((e) => e.type);
    expect(timeline).toMatchInlineSnapshot();
  });
});
```

- [ ] **Step 5: Run integration and snapshot tests**

Run: `npm run test:integration && npm run test:snapshot`
Expected: PASS; snapshot can be updated once and then locked.

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/server.ts packages/core/tests/integration packages/core/tests/snapshot
git commit -m "feat: e2e wiring and timeline snapshot verification"
```

---

### Task 13: Documentation, ADRs, and README

**Files:**
- Create: `README.md`
- Create: `docs/architecture.md`
- Create: `docs/state-machine.md`
- Create: `docs/tts-evaluation.md`
- Create: `docs/case-study.md`
- Create: `docs/adr/README.md`
- Create: `docs/adr/001-port-adapter-pattern.md`
- Create: `docs/adr/002-fsm-transition-table.md`
- Create: `docs/adr/003-mock-first-strategy.md`
- Create: `docs/adr/004-tts-vendor-selection.md`
- Create: `docs/adr/005-websocket-vs-sse.md`
- Create: `docs/adr/006-event-store-design.md`
- Create: `docs/adr/007-speech-interruption-policy.md`
- Create: `docs/adr/008-out-of-scope-decisions.md`

- [ ] **Step 1: Create README with quickstart, CI table, and replay rationale**

```md
# LIA Voice Avatar Prototype

> Case study: SDK-independent demonstration of TTS orchestration, formal state management, real-time sync, and deterministic replay.

## Quickstart

```bash
git clone <repo>
cd lia-voice-avatar
npm install
npm run dev:core
npm run dev:ui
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
```

- [ ] **Step 2: Create `docs/architecture.md` with Mermaid sequence diagram**

```md
# Architecture

## Sequence Diagram

```mermaid
sequenceDiagram
    participant TS as TranscriptSource
    participant TN as TranscriptNormalizer
    participant TH as TranscriptHub
    participant TD as TriggerDetector
    participant HE as HeuristicEngine
    participant ES as EventStore
    participant SM as StateOrchestrator
    participant TTS as TTSService
    participant WS as AvatarBridge
    participant UI as React UI

    TS->>TN: raw segment
    TN->>TH: normalized segment
    TH->>ES: TranscriptReceived
    TH->>TD: analyze text
    TD->>SM: TriggerMatched
    SM->>ES: StateTransitioned
    SM->>TTS: speak()
    TTS->>ES: TTSStarted
    TTS->>SM: TTSEnded
    SM->>WS: broadcastState
    WS->>UI: {v:1, type:"STATE_CHANGE"}
    TH->>HE: analyze segment
    HE->>SM: ThinkingDetected / NoteTakingDetected
```
```

- [ ] **Step 3: Create `docs/state-machine.md`**

```md
# State Machine

## States

IDLE, LISTENING, SPEAKING, THINKING, NOTE_TAKING

## Transition Table

| From | Signal | To | Guard |
|---|---|---|---|
| IDLE | TriggerMatched | SPEAKING | — |
| LISTENING | TriggerMatched | SPEAKING | !sessionTriggered |
| LISTENING | ThinkingDetected | THINKING | — |
| LISTENING | NoteTakingDetected | NOTE_TAKING | — |
| THINKING | TTSStarted | SPEAKING | — |
| THINKING | ThinkingTimeout | LISTENING | — |
| SPEAKING | TTSEnded | LISTENING | — |
| NOTE_TAKING | NoteTakingTimeout | LISTENING | — |

## Concurrency Matrix

| Incoming Signal | Current State | Action |
|---|---|---|
| ThinkingDetected | SPEAKING | reject and log `StateTransitionRejected` |
| NoteTakingDetected | SPEAKING | reject and log `StateTransitionRejected` |
| TriggerMatched | SPEAKING | reject and log `StateTransitionRejected` |
| TTSEnded | SPEAKING | LISTENING |

## Timeout Policy

- THINKING → LISTENING after 5000ms
- NOTE_TAKING → LISTENING after 3000ms
```

- [ ] **Step 4: Create ADR-007 and ADR-008**

```md
# ADR-007: Speech Interruption Policy

## Status: Accepted

## Decision
Use DROP policy for prototype TTS: if a speak request arrives while speech is active, ignore it.

## Alternatives Considered
- QUEUE: adds state and ordering complexity.
- INTERRUPT: requires abortable synthesis and barge-in support.

## Consequences
- Predictable behavior for demo.
- Rejection is visible through event logs.
```

```md
# ADR-008: Out-of-Scope Decisions

## Status: Accepted

## Decisions Documented Here

### Integration Mount Points (Case Study Handoff)
- `TranscriptSource` port: production path is `LiaSdkTranscriptSource` adapter.
- `TTSAdapter` port: production path is ElevenLabs or internal LIA audio adapter.
- Runtime selection: `TRANSCRIPT_SOURCE` and `ELEVENLABS_API_KEY` flags prove swappable adapter strategy.

### AbortSignal on TTS
Not implemented. MockTTS uses `setTimeout`, no HTTP stream to abort in the prototype.

### WebSocket Heartbeat / Ping-Pong
Not implemented. Local demo does not justify the extra reliability surface.

### Backpressure / Burst Handling
Not implemented. The prototype processes events synchronously in order. Production may need queue limits and coalescing.

### Relative Timing in Scenarios
Not implemented. Absolute `t` values are enough for 8 fixtures and easier to reason about.
```

- [ ] **Step 5: Create remaining ADR files (001-006)**

Each ADR should follow the same structure: Status, Context, Decision, Alternatives Considered, Consequences.

- [ ] **Step 6: Run full CI**

Run: `npm run ci`
Expected: PASS for all stages.

- [ ] **Step 7: Commit**

```bash
git add README.md docs
git commit -m "docs: complete architecture docs and ADR set"
```

---

## Self-Review Checklist

- [x] Spec coverage: vitest workspace, package tsconfigs, vite.config, trigger config, scenario types + `meetingTopic`, context types, dependencies, class-based normalizer, transcript adapter factory (`TRANSCRIPT_SOURCE`), tracing IDs, persistence, transition rejection, interrupt policy ADR, versioned WS protocol, NOTE_TAKEN output path, Lottie asset procurement, UI implementation, Mermaid diagram, replay rationale, ADR-007, ADR-008.
- [x] Placeholder scan: no TBD/TODO and no unresolved references.
- [x] Type consistency: `DomainEvent`, `BaseEvent`, `State`, `Signal`, `Context`, `TriggerResult`, `Clock`, `ScenarioEvent`, `StateTransitionDef` are used consistently.
- [x] Explicitly excluded items are documented in scope/ADR-008: `.env.example`, AbortSignal implementation, heartbeat, relative timing, replay CLI, Pino browser note.

## Delivery Milestones (14-Day Mapping)

| Days | Tasks | Focus |
|---|---|---|
| 1–2 | Tasks 1–3 | Scaffold, event store, clock |
| 3–4 | Tasks 4–5 | Transcript pipeline, trigger detector |
| 5–6 | Tasks 6–7 | FSM, TTS service |
| 7–8 | Tasks 8–11 | WS bridge + React demo UI + Lottie assets + note output |
| 9–10 | Tasks 9–10 | Heuristic engine + scenarios and replay tests |
| 11–12 | Tasks 10–11 | Stabilization pass on scenarios/UI and bug fixes |
| 13–14 | Tasks 12–13 | E2E wiring, docs, ADRs |

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-15-lia-voice-avatar-prototype.md`.

Two execution options:

1. Subagent-Driven (recommended) — dispatch a fresh subagent per task, review between tasks.
2. Inline Execution — execute tasks in this session with periodic checkpoints.

Which approach?
