import { WebSocketServer } from "ws";
import { SystemClock } from "./time/Clock";
import { EventStore } from "./events/EventStore";
import { createTranscriptSource } from "./transcript/createTranscriptSource";
import { TranscriptNormalizer } from "./transcript/TranscriptNormalizer";
import { TranscriptHub } from "./transcript/TranscriptHub";
import { detectTrigger } from "./trigger/TriggerDetector";
import { HeuristicEngine } from "./heuristic/HeuristicEngine";
import { StateOrchestrator } from "./state/StateOrchestrator";
import { TTSService } from "./tts/TTSService";
import { MockTTSAdapter } from "./tts/MockTTSAdapter";
import { ElevenLabsAdapter } from "./tts/ElevenLabsAdapter";
import { buildMeetingIntro } from "./tts/MeetingIntroTemplate";
import { AvatarBridge } from "./ws/AvatarBridge";
import { logger } from "./logging/logger";
import { randomUUID } from "node:crypto";
import type { NoteTaken } from "./events/domain-events";
import type { ScenarioEvent } from "@lia/scenarios/types";

const PORT = Number(process.env.PORT ?? 8080);

export function createServer(scenario: { meetingTopic: string; events: ScenarioEvent[] }) {
  const clock = new SystemClock();
  const store = new EventStore(clock);
  const sm = new StateOrchestrator(store, clock);
  const heuristic = new HeuristicEngine();

  const adapter = process.env.ELEVENLABS_API_KEY ? new ElevenLabsAdapter() : new MockTTSAdapter();
  const tts = new TTSService(adapter);

  const wss = new WebSocketServer({ port: PORT });
  const bridge = new AvatarBridge(wss, store, clock);

  tts.on("start", () => sm.dispatch("TTSStarted"));
  tts.on("end", () => {
    sm.dispatch("TTSEnded");
    bridge.broadcastState(sm.getState());
  });

  const hub = new TranscriptHub(new TranscriptNormalizer(), store, (seg) => {
    const trigger = detectTrigger(seg.text);
    if (trigger.matched) {
      sm.dispatch("TriggerMatched");
      bridge.broadcastState(sm.getState());
      tts.speak(buildMeetingIntro(scenario.meetingTopic));
    }

    const signal = heuristic.analyze(seg);
    if (signal) {
      sm.dispatch(signal);
      if (signal === "NoteTakingDetected") {
        store.appendWithTs<NoteTaken>({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "NOTE_TAKEN",
          payload: { rawText: seg.text, sourceSegmentId: seg.segmentId },
        });
        bridge.broadcastNote(seg.text, seg.segmentId);
      }
      bridge.broadcastState(sm.getState());
    }
  });

  const source = createTranscriptSource(clock, scenario.events);

  logger.info({ port: PORT }, "LIA Avatar server started");

  return { wss, source, hub, store, sm };
}
