# ADR-005: WebSocket vs SSE

## Status: Accepted

## Context
The React UI needs real-time state updates from the core server. Two main options: WebSocket (bidirectional) or Server-Sent Events (unidirectional).

## Decision
Use WebSocket (`ws` package) for the AvatarBridge communication layer.

## Alternatives Considered
- SSE: simpler, HTTP-native, but unidirectional (no future scenario selection from UI)
- Long polling: high latency, poor fit for real-time updates
- Socket.IO: adds unnecessary abstraction over raw WebSocket

## Consequences
- Bidirectional: UI can send scenario selection and commands back to server
- Low latency state broadcasts (sub-millisecond on localhost)
- Versioned protocol (`v:1`) enables future evolution
- No reconnection/heartbeat in prototype (documented in ADR-008)
