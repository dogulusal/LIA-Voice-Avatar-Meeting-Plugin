# ADR-003: Mock-First Delivery Strategy

## Status: Accepted

## Context
The prototype must demonstrate full pipeline behavior on day 1 without waiting for SDK access, API keys, or infrastructure setup.

## Decision
Implement mock adapters as the primary development path:
- `MockScenarioSource`: replays timestamped transcript events from JSON fixtures
- `MockTTSAdapter`: simulates speech synthesis with deterministic timing
- `SystemClock` with Vitest fake timers: enables time-travel testing

## Alternatives Considered
- Real-first with mocks added later: blocks development on external dependencies
- Record/replay proxy: complex infrastructure for a prototype

## Consequences
- Development proceeds independently of external services
- Tests are deterministic and fast (no network, no real timers)
- 8 scenario fixtures cover edge cases impossible to reproduce live
- Production adapters can be validated independently when available
