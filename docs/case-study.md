# Case Study: LIA Voice Avatar Prototype

## Problem Statement

LIA needed a demonstrable prototype showing how an AI meeting assistant could provide real-time voice responses and animated avatar presence during meetings, without coupling to any specific meeting SDK.

## Approach

### SDK Independence
The prototype uses a port/adapter architecture where all external dependencies (transcript source, TTS engine, meeting platform) sit behind interfaces. This enables:
- Development without SDK access
- Deterministic testing with mock implementations
- Easy adapter swap when production SDK becomes available

### Deterministic Replay
Rather than requiring live meetings for testing, the system uses scenario fixtures with timestamped events. A Clock abstraction combined with Vitest fake timers enables deterministic replay of any meeting scenario.

### Formal State Management
A declarative FSM with explicit transition table prevents invalid states and provides clear concurrency policy documentation. Every transition and rejection is captured in the event store.

### Event-Driven Architecture
An append-only EventStore with correlation and causation IDs provides full traceability. Every system action is reconstructible from the event log.

## Results

- 8 scenario fixtures covering happy path and edge cases
- Full deterministic replay with snapshot regression tests
- Clear integration handoff points documented via adapters
- Architecture Decision Records capturing all trade-offs
- Working demo UI with real-time avatar state sync

## Integration Handoff Points

| Component | Current | Production Path |
|---|---|---|
| TranscriptSource | MockScenarioSource | LiaSdkTranscriptSource |
| TTSAdapter | MockTTSAdapter | ElevenLabsAdapter |
| AvatarBridge | Local WebSocket | Meeting platform embed |
