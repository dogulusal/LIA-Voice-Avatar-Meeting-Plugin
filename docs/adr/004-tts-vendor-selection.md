# ADR-004: TTS Vendor Selection

## Status: Accepted

## Context
The prototype needs text-to-speech capability for meeting introductions and responses. The selected vendor must support Turkish, offer good voice quality, and have a simple integration path.

## Decision
Select ElevenLabs as the TTS vendor for the prototype adapter skeleton.

## Alternatives Considered
- Azure Neural TTS: lower cost, excellent Turkish support, but requires SDK setup
- Google WaveNet: good quality, but gRPC adds complexity
- Local TTS (Piper/Coqui): no network dependency, but lower quality and larger setup

## Consequences
- Simple REST API integration (single HTTP call for synthesis)
- Streaming support available for future latency optimization
- Higher per-character cost acceptable for prototype volume
- Adapter interface means vendor can be swapped without pipeline changes
