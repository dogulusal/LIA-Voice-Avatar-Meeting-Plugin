# State Machine

## States

IDLE, LISTENING, SPEAKING, THINKING, NOTE_TAKING

## Transition Table

| From | Signal | To | Guard |
|---|---|---|---|
| IDLE | TriggerMatched | SPEAKING | — |
| LISTENING | TriggerMatched | SPEAKING | !sessionTriggered |
| LISTENING | ThinkingDetected | THINKING | — |
| LISTENING | NoteTakingDetected | NOTE_TAKING | — |
| THINKING | TTSStarted | SPEAKING | — |
| THINKING | ThinkingTimeout | LISTENING | — |
| SPEAKING | TTSEnded | LISTENING | — |
| NOTE_TAKING | NoteTakingTimeout | LISTENING | — |

## Concurrency Matrix

| Incoming Signal | Current State | Action |
|---|---|---|
| ThinkingDetected | SPEAKING | reject and log `StateTransitionRejected` |
| NoteTakingDetected | SPEAKING | reject and log `StateTransitionRejected` |
| TriggerMatched | SPEAKING | reject and log `StateTransitionRejected` |
| TTSEnded | SPEAKING | LISTENING |

## Timeout Policy

- THINKING → LISTENING after 5000ms
- NOTE_TAKING → LISTENING after 3000ms
