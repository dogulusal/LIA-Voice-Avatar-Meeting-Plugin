# ADR-006: Event Store Design

## Status: Accepted

## Context
The system needs a record of all domain events for debugging, replay, and audit. Events must carry enough context to reconstruct system behavior.

## Decision
Implement an append-only in-memory EventStore with:
- Monotonic sequence numbers
- Correlation ID (groups related events in a flow)
- Causation ID (links cause → effect)
- Timestamp from Clock abstraction
- Type-based querying (`byType()`)

## Alternatives Considered
- Database-backed store: unnecessary for prototype, adds infrastructure
- Simple array without metadata: loses traceability
- External event bus (Redis Streams, Kafka): massive overkill for single-process prototype

## Consequences
- Full event history available for debugging and snapshot tests
- Correlation/causation IDs enable distributed-tracing-style analysis
- In-memory storage means state is lost on restart (acceptable for prototype)
- `byType()` queries enable efficient filtering in tests
