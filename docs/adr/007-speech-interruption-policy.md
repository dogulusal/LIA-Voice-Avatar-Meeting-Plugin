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
