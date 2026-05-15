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

## Layer Responsibilities

| Layer | Module | Responsibility |
|---|---|---|
| Ingestion | TranscriptSource, TranscriptNormalizer, TranscriptHub | Accept raw transcript, normalize, emit events |
| Detection | TriggerDetector, HeuristicEngine | Identify triggers and behavioral signals |
| Orchestration | StateOrchestrator, TTSService | Manage FSM transitions and speech synthesis |
| Output | AvatarBridge, React UI | Broadcast state over WebSocket, render avatar |
| Infrastructure | EventStore, Clock, Logger | Append-only event log, deterministic time, structured logs |
