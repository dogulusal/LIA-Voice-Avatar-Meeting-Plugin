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
