# TTS Vendor Evaluation

## Criteria

| Criterion | Weight | ElevenLabs | Azure Neural | Google WaveNet |
|---|---|---|---|---|
| Latency (TTFB) | High | ~300ms | ~200ms | ~250ms |
| Voice Quality | High | Excellent | Very Good | Very Good |
| Turkish Support | Medium | Good | Excellent | Good |
| Cost per 1M chars | Medium | $30 | $16 | $16 |
| API Simplicity | Low | Simple REST | SDK required | REST + gRPC |
| Streaming Support | Medium | Yes | Yes | Yes |

## Decision

ElevenLabs selected for prototype due to:
1. Superior voice quality for natural conversation feel
2. Simple REST API reduces integration complexity
3. Streaming support enables future low-latency path
4. Well-documented multilingual (including Turkish) capability

## Adapter Strategy

Port/adapter pattern allows vendor swap without pipeline changes:
- `MockTTSAdapter`: deterministic, zero-latency for testing
- `ElevenLabsAdapter`: production-ready skeleton with streaming path
- Future: any adapter implementing `TTSAdapter` interface
