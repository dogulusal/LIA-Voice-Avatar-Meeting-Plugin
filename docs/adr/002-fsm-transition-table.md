# ADR-002: FSM Transition Table Design

## Status: Accepted

## Context
The avatar has multiple visual/audio states (IDLE, LISTENING, SPEAKING, THINKING, NOTE_TAKING). State transitions must be predictable, auditable, and prevent invalid concurrent states.

## Decision
Use a declarative transition table (`transitions.ts`) mapping `{from, signal} → to`. The `StateOrchestrator` looks up valid transitions and rejects invalid ones with a logged event.

## Alternatives Considered
- XState: powerful but adds dependency weight and learning curve for a 5-state system
- Switch/case in orchestrator: harder to audit and modify
- Event-sourced state reconstruction: adds complexity without benefit at this scale

## Consequences
- Transition table is readable as documentation
- Adding new states/signals requires only a table entry
- Invalid transitions are explicitly rejected and logged
- Concurrency policy is encoded in the table (no `from: SPEAKING` entries for ThinkingDetected)
