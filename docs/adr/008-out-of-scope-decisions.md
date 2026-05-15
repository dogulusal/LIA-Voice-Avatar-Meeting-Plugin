# ADR-008: Out-of-Scope Decisions

## Status: Accepted

## Context
Several features were considered but deliberately excluded from the prototype scope to maintain focus on core demonstration value.

## Decisions

### AbortSignal on TTS
Not implemented. MockTTS uses `setTimeout`; no HTTP stream to abort in the prototype. Production ElevenLabs adapter would need `AbortController` for barge-in support.

### WebSocket Heartbeat / Ping-Pong
Not implemented. Local demo does not justify the reliability surface. Production deployment would need reconnection logic and heartbeat intervals.

### Backpressure / Burst Handling
Not implemented. The prototype processes events synchronously in order. Production may need queue limits, coalescing, and load shedding.

### Relative Timing in Scenarios
Not implemented. Absolute `t` values in scenario fixtures are sufficient for 8 fixtures and easier to reason about than delta-based timing.

### Lip-Sync Animation
Not implemented. Lottie state animations (listening, speaking, thinking, note-taking) provide sufficient visual feedback for the prototype. Lip-sync would require phoneme-level TTS output.

### Replay CLI
Not implemented. Programmatic replay via `MockScenarioSource` in tests is sufficient. A CLI tool would add value for non-developer stakeholders but is out of scope.

## Consequences
- Reduced scope enables 14-day delivery timeline
- Each exclusion has a clear production upgrade path
- Integration handoff documentation references these decisions
