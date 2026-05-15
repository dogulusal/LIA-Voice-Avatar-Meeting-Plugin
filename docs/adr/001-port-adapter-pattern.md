# ADR-001: Port/Adapter Pattern

## Status: Accepted

## Context
The prototype must demonstrate integration readiness without requiring actual SDK access. External dependencies (transcript source, TTS engine, meeting platform) must be swappable.

## Decision
Use hexagonal architecture (ports and adapters) for all external boundaries:
- `TranscriptSource` interface with `MockScenarioSource` and `LiaSdkTranscriptSource` adapters
- `TTSAdapter` interface with `MockTTSAdapter` and `ElevenLabsAdapter` adapters
- Runtime selection via environment variables (`TRANSCRIPT_SOURCE`, `ELEVENLABS_API_KEY`)

## Alternatives Considered
- Direct coupling to a specific SDK: faster initial development but blocks testing and portability
- Plugin system with dynamic loading: over-engineered for a prototype

## Consequences
- All business logic is testable without external dependencies
- Adapter swap requires zero changes to core pipeline
- Integration handoff is documented through interface contracts
