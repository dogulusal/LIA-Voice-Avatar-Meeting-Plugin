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
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { NoteTaken } from "./events/domain-events";
import type { ScenarioEvent } from "@lia/scenarios/types";

const PORT = Number(process.env.PORT ?? 8080);

type ScenarioPayload = { meetingTopic: string; events: ScenarioEvent[] };

const SCENARIO_NAME_RE = /^[a-z0-9-]+$/i;

function setCors(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  setCors(res);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function loadScenarioByName(name: string): Promise<ScenarioPayload> {
  if (!SCENARIO_NAME_RE.test(name)) {
    throw new Error("Invalid scenario name format");
  }

  const scenarioFile = new URL(`../../../packages/scenarios/${name}.json`, import.meta.url);
  const raw = await readFile(scenarioFile, "utf8");
  return JSON.parse(raw) as ScenarioPayload;
}

export function createServer(scenario: ScenarioPayload) {
  const clock = new SystemClock();
  const store = new EventStore(clock);
  const sm = new StateOrchestrator(store, clock);
  const heuristic = new HeuristicEngine();
  let currentScenario = scenario;

  const adapter = process.env.ELEVENLABS_API_KEY ? new ElevenLabsAdapter() : new MockTTSAdapter();
  const tts = new TTSService(adapter);

  const httpServer = createHttpServer();
  const wss = new WebSocketServer({ server: httpServer });
  const bridge = new AvatarBridge(wss, store, clock);

  const onListenError = (error: NodeJS.ErrnoException): void => {
    if (error.code === "EADDRINUSE") {
      logger.error(
        { port: PORT },
        "Port is already in use. Stop the running core server or set a different PORT environment variable."
      );
      process.exitCode = 1;
      process.exit();
      return;
    }

    logger.error({ error }, "Server failed to start");
    process.exitCode = 1;
    process.exit();
  };

  httpServer.on("error", onListenError);
  wss.on("error", onListenError);

  let source = createTranscriptSource(clock, currentScenario.events);

  let currentTTSRequestId: string | null = null;
  let lastBargeInTs: number = 0;
  let postTTSState: "THINKING" | "NOTE_TAKING" | "IDLE" | null = null;
  let stateExitTimer: ReturnType<typeof setTimeout> | null = null;
  let meetingStartTs: number | null = null;
  const BARGEIN_COOLDOWN_MS = 2000;
  const STATE_EXIT_DELAY_MS = 5000;

  tts.on("start", ({ text, requestId }: { text: string; requestId: string }) => {
    currentTTSRequestId = requestId;
    // Clear any pending state exit timer when TTS starts (transition will clear SM timeout too)
    if (stateExitTimer) {
      clearTimeout(stateExitTimer);
      stateExitTimer = null;
    }
    sm.dispatch("TTSStarted");
    bridge.broadcastState(sm.getState());
    bridge.broadcastTTSSpeak(text, requestId);
  });
  tts.on("end", ({ requestId }: { requestId: string }) => {
    if (postTTSState === "THINKING") {
      sm.dispatch("TTSEndedToThinking");
      postTTSState = null;
      bridge.broadcastState(sm.getState());
      bridge.broadcastTTSEnd(requestId);
      currentTTSRequestId = null;
      // Schedule exit speech after 3 seconds in THINKING state
      stateExitTimer = setTimeout(() => {
        stateExitTimer = null;
        if (sm.getState() === "THINKING") {
          tts.speak("Bu konu hakkında aklıma hiçbir şey gelmedi.");
        }
      }, STATE_EXIT_DELAY_MS);
      return;
    }
    if (postTTSState === "NOTE_TAKING") {
      sm.dispatch("TTSEndedToNoteTaking");
      postTTSState = null;
      bridge.broadcastState(sm.getState());
      bridge.broadcastTTSEnd(requestId);
      currentTTSRequestId = null;
      // Schedule exit speech after 3 seconds in NOTE_TAKING state
      stateExitTimer = setTimeout(() => {
        stateExitTimer = null;
        if (sm.getState() === "NOTE_TAKING") {
          tts.speak("Notlarımı aldım, devam edebiliriz.");
        }
      }, STATE_EXIT_DELAY_MS);
      return;
    }
    if (postTTSState === "IDLE") {
      sm.dispatch("TTSEndedToIdle");
      postTTSState = null;
      bridge.broadcastState(sm.getState());
      bridge.broadcastTTSEnd(requestId);
      currentTTSRequestId = null;
      logger.info("Meeting ended — returned to IDLE");
      return;
    }
    sm.dispatch("TTSEnded");
    bridge.broadcastState(sm.getState());
    bridge.broadcastTTSEnd(requestId);
    currentTTSRequestId = null;
  });

  function processTranscriptSegment(seg: { text: string; segmentId: string; speaker: string }): void {
    // Barge-in detection: if LIA is speaking and someone says "lia", interrupt
    if (sm.getState() === "SPEAKING" && /\blia\b/i.test(seg.text)) {
      const now = clock.now();
      if (now - lastBargeInTs < BARGEIN_COOLDOWN_MS) {
        return; // Cooldown active — ignore
      }
      lastBargeInTs = now;

      sm.dispatch("BargeInDetected");
      currentTTSRequestId = null;
      tts.abort();
      bridge.broadcastTTSAbort();
      bridge.broadcastState(sm.getState());
      return;
    }

    const trigger = detectTrigger(seg.text);
    if (trigger.matched) {
      sm.dispatch("TriggerMatched");
      bridge.broadcastState(sm.getState());
      meetingStartTs = clock.now();
      tts.speak(buildMeetingIntro(currentScenario.meetingTopic));
      return;
    }

    const signal = heuristic.analyze(seg);
    if (signal) {
      if (signal === "MeetingEndDetected") {
        // Calculate meeting duration
        let durationText = "";
        if (meetingStartTs) {
          const elapsedMs = clock.now() - meetingStartTs;
          const totalMinutes = Math.round(elapsedMs / 60_000);
          if (totalMinutes < 1) {
            durationText = " Bu toplantı yaklaşık 1 dakikadan kısa sürdü.";
          } else if (totalMinutes === 1) {
            durationText = " Bu toplantı yaklaşık 1 dakika sürdü.";
          } else {
            durationText = ` Bu toplantı yaklaşık ${totalMinutes} dakika sürdü.`;
          }
        }
        // Speak farewell, then transition to IDLE after TTS ends
        postTTSState = "IDLE";
        tts.speak(`Tamam, toplantıyı bitiriyorum.${durationText} Herkese iyi günler, görüşmek üzere!`);
        return;
      }

      if (signal === "ThinkingDetected") {
        // Speak first, then transition to THINKING after TTS ends
        postTTSState = "THINKING";
        tts.speak("Düşünmek için biraz zamana ihtiyacım var.");
        return;
      }

      if (signal === "NoteTakingDetected") {
        // Store note immediately
        store.appendWithTs<NoteTaken>({
          eventId: randomUUID(),
          correlationId: randomUUID(),
          type: "NOTE_TAKEN",
          payload: { rawText: seg.text, sourceSegmentId: seg.segmentId },
        });
        bridge.broadcastNote(seg.text, seg.segmentId);
        // Speak first, then transition to NOTE_TAKING after TTS ends
        postTTSState = "NOTE_TAKING";
        tts.speak("Hemen not alıyorum.");
        return;
      }

      sm.dispatch(signal);
      bridge.broadcastState(sm.getState());
    }
  }

  const hub = new TranscriptHub(new TranscriptNormalizer(), store, processTranscriptSegment);

  // Handle live transcript from browser microphone
  bridge.setLiveTranscriptHandler((text, speaker) => {
    const segmentId = `live-${randomUUID()}`;
    processTranscriptSegment({ text, segmentId, speaker: speaker || "user" });
  });

  async function startSource(): Promise<void> {
    await source.start((segment) => hub.ingest(segment));
  }

  async function replayScenario(name: string): Promise<void> {
    const nextScenario = await loadScenarioByName(name);
    await source.stop();
    store.clear();
    sm.reset();
    meetingStartTs = null;

    currentScenario = nextScenario;
    source = createTranscriptSource(clock, currentScenario.events);
    await startSource();
    bridge.broadcastState(sm.getState());

    logger.info({ scenario: name }, "Scenario replay started");
  }

  httpServer.on("request", async (req, res) => {
    const method = req.method ?? "GET";
    const reqUrl = req.url ?? "/";

    if (method === "OPTIONS") {
      setCors(res);
      res.statusCode = 204;
      res.end();
      return;
    }

    if (method === "GET" && reqUrl === "/api/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "POST" && reqUrl.startsWith("/api/scenario/play")) {
      try {
        const body = await readBody(req);
        const parsed = body ? (JSON.parse(body) as { scenario?: string }) : {};
        const scenarioName = parsed.scenario;

        if (!scenarioName) {
          sendJson(res, 400, { ok: false, error: "scenario is required" });
          return;
        }

        await replayScenario(scenarioName);
        sendJson(res, 200, { ok: true, scenario: scenarioName });
      } catch (error) {
        logger.warn({ error }, "Failed to replay scenario");
        sendJson(res, 400, { ok: false, error: "Failed to start scenario" });
      }
      return;
    }

    if (method === "POST" && reqUrl.startsWith("/api/live/start")) {
      try {
        const body = await readBody(req);
        const parsed = body ? (JSON.parse(body) as { scenario?: string }) : {};
        const scenarioName = parsed.scenario;

        if (!scenarioName) {
          sendJson(res, 400, { ok: false, error: "scenario is required" });
          return;
        }

        const nextScenario = await loadScenarioByName(scenarioName);

        await source.stop();
        store.clear();
        sm.reset();
        meetingStartTs = null;

        currentScenario = nextScenario;
        currentTTSRequestId = null;

        source = createTranscriptSource(clock, []);

        sm.dispatch("MicActivated");
        bridge.broadcastState(sm.getState());

        sendJson(res, 200, {
          ok: true,
          scenario: scenarioName,
          meetingTopic: nextScenario.meetingTopic,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("ENOENT")) {
          sendJson(res, 404, { ok: false, error: "Scenario not found" });
        } else {
          logger.warn({ error }, "Failed to start live mode");
          sendJson(res, 500, { ok: false, error: "Internal server error" });
        }
      }
      return;
    }

    if (method === "GET" && reqUrl === "/api/scenarios") {
      try {
        const scenariosDir = new URL("../../../packages/scenarios", import.meta.url);
        const files = await readdir(scenariosDir);

        const scenarios = await Promise.all(
          files
            .filter((f) => f.endsWith(".json") && /^\d{2}-/.test(f))
            .sort()
            .map(async (f) => {
              const filePath = new URL(f, scenariosDir + "/");
              const data = JSON.parse(await readFile(filePath, "utf8")) as {
                name?: string;
                description?: string;
                descriptionTr?: string;
              };
              const id = f.replace(".json", "");
              return {
                id,
                name: data.name ?? id,
                description: data.description ?? "",
                descriptionTr: data.descriptionTr ?? data.description ?? "",
              };
            })
        );

        sendJson(res, 200, { ok: true, scenarios });
      } catch (error) {
        logger.warn({ error }, "Failed to load scenarios");
        sendJson(res, 500, { ok: false, error: "Failed to load scenarios" });
      }
      return;
    }

    sendJson(res, 404, { ok: false, error: "Not found" });
  });

  httpServer.listen(PORT, () => {
    logger.info({ port: PORT }, "LIA Avatar server started");
  });

  return { wss, source, hub, store, sm, startSource, replayScenario, httpServer };
}

async function main(): Promise<void> {
  const scenarioPath = process.env.SCENARIO_FILE
    ? resolve(process.cwd(), process.env.SCENARIO_FILE)
    : new URL("../../../packages/scenarios/01-happy-path.json", import.meta.url);
  const scenario = JSON.parse(await readFile(scenarioPath, "utf8")) as { meetingTopic: string; events: ScenarioEvent[] };
  const runtime = createServer(scenario);

  await runtime.startSource();
  logger.info({ scenario: scenarioPath }, "LIA Avatar dev runtime started");

  process.stdin.resume();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main().catch((error: unknown) => {
    logger.error({ error }, "Failed to start LIA Avatar dev runtime");
    process.exitCode = 1;
  });
}
