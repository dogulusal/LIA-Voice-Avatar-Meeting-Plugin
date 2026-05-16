# Implementation Plan: Mikrofon Live Mode + Barge-in + Senaryo UI

**Spec:** [2026-05-15-mic-bargein-scenario-ui-design.md](../specs/2026-05-15-mic-bargein-scenario-ui-design.md)  
**Tarih:** 2026-05-15  
**Approach:** Modular, test-driven — State tier → WebSocket tier → UI tier

---

## Faz 1: State Machine Genişlemesi (Sinyal & Transition)

### 1.1 Signal Union'ını Güncelle
- **Dosya:** `packages/core/src/state/types.ts`
- `Signal` union'a `"MicActivated"` ve `"BargeInDetected"` ekle
- Mevcut signals: `TriggerMatched, TTSStarted, TTSEnded, ThinkingDetected, NoteTakingDetected, ThinkingTimeout, NoteTakingTimeout`
- **Yeni:** `"MicActivated"`, `"BargeInDetected"`

**Kod:**
```typescript
export type Signal =
  | "TriggerMatched"
  | "TTSStarted"
  | "TTSEnded"
  | "ThinkingDetected"
  | "NoteTakingDetected"
  | "ThinkingTimeout"
  | "NoteTakingTimeout"
  | "MicActivated"              // Yeni
  | "BargeInDetected";           // Yeni
```

### 1.2 Transition Table'ı Güncelle
- **Dosya:** `packages/core/src/state/transitions.ts`
- 2 yeni transition ekle:
  1. `{ from: "IDLE", signal: "MicActivated", to: "LISTENING" }`
  2. `{ from: "SPEAKING", signal: "BargeInDetected", to: "LISTENING" }`

**Test:**
- `MicActivated` sinyali IDLE→LISTENING geçişi sağlar
- `BargeInDetected` sinyali SPEAKING→LISTENING geçişi sağlar
- Mevcut testler hala geçer

---

## Faz 2: TTS Service Abort Desteği

### 2.1 TTSService.abort() Metodu
- **Dosya:** `packages/core/src/tts/TTSService.ts`
- `abort()` metodu ekle:
  - Mevcut TTS isteğini adapter'den iptal eder
  - `TTSEnded` event'ini emit eder (veya sonraki adapter call'ı için pending flag)
  - **Not:** Emit edilen event'i ignore etmek için, `processTranscriptSegment`'te dispatch sonrası `currentTTSRequestId = null` set edilecek

```typescript
abort(): void {
  if (this.currentAdapter && typeof this.currentAdapter.abort === 'function') {
    this.currentAdapter.abort();
  }
  // end event trigger edilecek (adapter'e göre)
}
```

### 2.2 MockTTSAdapter.abort()
- **Dosya:** `packages/core/src/tts/MockTTSAdapter.ts`
- Mock'da abort: sadece timeout clear'ı ve end event emit'i

```typescript
abort(): void {
  if (this.timeoutId) {
    clearTimeout(this.timeoutId);
    this.timeoutId = null;
  }
  this.emit('end', { requestId: this.currentRequestId });
  this.currentRequestId = null;
}
```

### 2.3 ElevenLabsAdapter.abort()
- **Dosya:** `packages/core/src/tts/ElevenLabsAdapter.ts`
- AbortController'ı trigger et (Fetch API)
- WebRTC/WebSocket bağlantısını kapat (varsa)
- End event emit et

```typescript
abort(): void {
  if (this.abortController) {
    this.abortController.abort();
    this.abortController = new AbortController();
  }
  this.emit('end', { requestId: this.currentRequestId });
  this.currentRequestId = null;
}
```

**Test:**
- `abort()` çağrılıp `end` event'i emit edilir
- MockTTSAdapter: timeout clear edilir + end event emit edilir (handler'da ignore — requestId mismatch)
- ElevenLabsAdapter: AbortController trigger edilir

---

## Faz 3: Barge-in Algılama & TTS Kesme (Backend)

### 3.1 processTranscriptSegment Güncelle + Barge-in Cooldown
- **Dosya:** `packages/core/src/server.ts` — `processTranscriptSegment` fonksiyonu
- Backend'de global state ekle:
  ```typescript
  let lastBargeInTs: number = 0;
  const BARGEIN_COOLDOWN_MS = 2000;
  ```
- Mantık:
  ```
  if (state === "SPEAKING") {
    if (text matches /\blia\b/i) {
      const now = clock.now();
      if (now - lastBargeInTs < BARGEIN_COOLDOWN_MS) {
        return;  // Cooldown'da — yoksay
      }
      lastBargeInTs = now;
      
      sm.dispatch("BargeInDetected")      // ← Önce state geçişi
      currentTTSRequestId = null          // ← Abort'un end event'ini ignore et
      tts.abort()                         // ← Sonra abort
      bridge.broadcastTTSAbort()
      bridge.broadcastState(...)
      return                              // ← Diğer processing'i atla
    }
  }
  // Varolan trigger/heuristic logic...
  ```

**Sınır Durumları:**
- `/\blia\b/i`: Kelime sınırı kontrol eder → "Italia", "familia" false pozitif yaratmaz
- "lia" her halde (başında, ortada, sonunda) eşleşir: "LIA dur", "Lia dur", "dur lia"

### 3.2 AvatarBridge.broadcastTTSAbort()
- **Dosya:** `packages/core/src/ws/AvatarBridge.ts`
- Yeni method ekle:
  ```typescript
  broadcastTTSAbort(): void {
    this.broadcast({ type: "TTS_ABORT" });
  }
  ```

**Test:**
- Barge-in algılanıp `BargeInDetected` dispatch edilir
- State geçişi doğru yapılır (SPEAKING→LISTENING)
- `currentTTSRequestId` null'lanır (end event ignore için)
- `abort()` çağrılır
- `broadcastTTSAbort()` tüm client'lara mesaj gönderir
- Cooldown: 2 saniye içinde tekrar "lia" → dropped; 2+ saniye sonra → işlenir

---

## Faz 4: Live Mode Endpoint

### 4.1 POST /api/live/start Endpoint'i
- **Dosya:** `packages/core/src/server.ts`
- Mevcut `/api/scenario/play` endpoint'ten sonra:
  ```typescript
  if (method === "POST" && reqUrl.startsWith("/api/live/start")) {
    try {
      const body = await readBody(req);
      const parsed = body ? (JSON.parse(body) as { scenario?: string }) : {};
      const scenarioName = parsed.scenario;

      if (!scenarioName) {
        sendJson(res, 400, { ok: false, error: "scenario is required" });
        return;
      }

      const nextScenario = await loadScenarioByName(scenarioName);  // 404 throw eder
      
      await source.stop();
      store.clear();
      sm.reset();
      
      currentScenario = nextScenario;
      currentTTSRequestId = null;
      
      // Transcript source başlatma (replay değil, canlı input için hazır)
      source = createTranscriptSource(clock, []);  // Boş events
      
      sm.dispatch("MicActivated");  // IDLE→LISTENING
      bridge.broadcastState(sm.getState());
      
      sendJson(res, 200, {
        ok: true,
        scenario: scenarioName,
        meetingTopic: nextScenario.meetingTopic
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
  ```

**Test:**
- `{ scenario: "04-question-to-lia" }` → 200, meetingTopic döner
- `{ scenario: "nonexistent" }` → 404
- `{}` (boş body) → 400
- State IDLE→LISTENING geçişi yapılır
- Transcript replay başlamaz (source.start() çağrılmaz)

---

## Faz 5: Senaryo Listesi Endpoint

### 5.1 GET /api/scenarios Endpoint'i
- **Dosya:** `packages/core/src/server.ts`
- Scenarios klasörü tarama ve metadata çıkarma:
  ```typescript
  if (method === "GET" && reqUrl === "/api/scenarios") {
    try {
      const scenariosDir = new URL("../../../packages/scenarios", import.meta.url);
      const files = await readdir(scenariosDir);
      
      const scenarios = await Promise.all(
        files
          .filter(f => f.endsWith('.json') && /^\d{2}-/.test(f))
          .map(async (f) => {
            const path = new URL(f, scenariosDir);
            const data = JSON.parse(await readFile(path, 'utf8'));
            const id = f.replace('.json', '');
            return {
              id,
              name: data.name || id,
              description: data.description || "",
              descriptionTr: data.descriptionTr || data.description || ""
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
  ```

**Test:**
- GET /api/scenarios → 200 + scenarios array döner
- Her senaryo: `{ id, name, description, descriptionTr }`
- Sıralama: dosya ismi sırasına göre (01-..., 02-..., ...)

---

## Faz 6: Frontend TTS Abort & WebSocket Handler

### 6.1 useAvatarSocket.ts — TTS_ABORT Handler
- **Dosya:** `packages/ui/src/hooks/useAvatarSocket.ts`
- WebSocket message handler'da:
  ```typescript
  case "TTS_ABORT":
    clearPendingTTS();  // Pending TTS'yi temizle
    if (onAbort) onAbort();  // Callback opsiyonel
    break;
  ```

### 6.2 useSpeechSynthesis.ts — Cancel Support
- **Dosya:** `packages/ui/src/hooks/useSpeechSynthesis.ts`
- TTS_ABORT mesajı gelince `speechSynthesis.cancel()` çağır
- Hook export: `cancel()` metodu ekle

```typescript
const cancel = useCallback(() => {
  speechSynthesis.cancel();
  setIsSpeaking(false);
}, []);

return { speak, cancel, isSpeaking, audioLevel };
```

- **Dosya:** `packages/ui/src/App.tsx`
- Hook'dan `cancel` al ve TTS_ABORT handler'da çağır

**Test:**
- TTS_ABORT WebSocket mesajı gelince `speechSynthesis.cancel()` çağrılır
- UI state güncellenir (isSpeaking → false)
- Avatar animasyonu LISTENING'e geçer

---

## Faz 7: UI — Canlı Mod Butonu & Senaryo Açıklamaları

### 7.1 ScenarioSelector Bileşeni
- **Dosya:** `packages/ui/src/components/ScenarioSelector.tsx`
- Mount'da `/api/scenarios` fetch et
- State: `{ selectedScenario, scenarios, description }`
- Render:
  ```tsx
  <div>
    <label>Senaryo Seçin:</label>
    <select value={selectedScenario} onChange={handleChange}>
      {scenarios.map(s => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </select>
    {description && <p className="scenario-desc">{description}</p>}
  </div>
  ```

### 7.2 App.tsx — Canlı Mod Butonu
- **Dosya:** `packages/ui/src/App.tsx`
- "Oynat" butonunun yanına "🎙️ Canlı Mod" butonu:
  ```tsx
  <button onClick={handleLiveMode} disabled={!selectedScenario}>
    🎙️ Canlı Mod
  </button>
  ```

- Handler:
  ```typescript
  async function handleLiveMode(): Promise<void> {
    if (!selectedScenario) return;
    
    setStatus("Canlı mod başlatılıyor...");
    try {
      const res = await fetch(`${CORE_API_BASE}/api/live/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: selectedScenario })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Live mode başlatılamadı");
      }

      const data = await res.json();
      setStatus(`Canlı mod başladı — dinleniyor (${data.meetingTopic})`);
      setLiveLines([]);
      
      // Mikrofon otomatik aç
      if (!isListening) {
        toggleMic();
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Hata oluştu");
    }
  }
  ```

**Test:**
- Scenario seçmeden "Canlı Mod" disabled
- Tıklandığında `/api/live/start` çağrılır
- Başarı: status mesajı + mikrofon açılır
- Hata (404/400): error mesajı gösterilir

### 7.3 Senaryo JSON'ları — descriptionTr Alanı
- **Dosyalar:** `packages/scenarios/*.json`
- Her JSON'a `"descriptionTr"` alanı ekle (varsa `"description"` üzerine yazma, yoksa yeni field):

```json
{
  "name": "Happy Path",
  "description": "Normal meeting flow...",
  "descriptionTr": "Normal toplantı akışı: tetikleme → selamlama → soru → karar",
  "meetingTopic": "Q3 sprint plan",
  ...
}
```

---

## Test Planı

### Unit Tests

#### State Machine
- ✅ `MicActivated` → IDLE→LISTENING
- ✅ `BargeInDetected` → SPEAKING→LISTENING
- ✅ Mevcut 8 senaryo replay testleri hala geçer

#### TTS Service
- ✅ `TTSService.abort()` → `end` event emit
- ✅ MockTTSAdapter: timeout clear
- ✅ ElevenLabsAdapter: AbortController abort

#### Barge-in Algılama
- ✅ SPEAKING state'inde `"lia"` algılanır
- ✅ `/\blia\b/i` regex: "Italia" → false, "lia dur" → true
- ✅ Non-SPEAKING state'lerde ignored
- ✅ Cooldown: 2 saniye içinde tekrar → dropped; 2+ saniye sonra → işlenir
- ✅ MockTTSAdapter abort: end event emit ama handler ignore (requestId mismatch)

#### Endpoints
- ✅ `POST /api/live/start { scenario: "01-happy-path" }` → 200 + state LISTENING
- ✅ `POST /api/live/start { scenario: "nonexistent" }` → 404
- ✅ `POST /api/live/start {}` → 400
- ✅ `GET /api/scenarios` → 200 + scenarios array

### Integration Tests
- ✅ Live mode başladıktan sonra mikrofon input → trigger detection → SPEAKING
- ✅ SPEAKING'de "lia" input → barge-in → LISTENING
- ✅ Barge-in sonrası yeni trigger → SPEAKING

### UI Tests
- ✅ ScenarioSelector: `/api/scenarios` fetch → dropdown doldur
- ✅ Canlı Mod butonu: senaryo seçilmişse enabled
- ✅ Tıklandığında: `/api/live/start` çağrılır + mikrofon açılır
- ✅ Error handling: message gösterilir

---

## İletişim & Entegrasyon Notları

### Event Flow (Canlı Mod)
```
UI: "Canlı Mod" tıkla → POST /api/live/start
Backend: state IDLE→LISTENING, WebSocket broadca st
Frontend: state subscriptions güncelle, mikrofon aç
Kullanıcı: konuş → "toplantıya başlıyoruz" → trigger algılanır
Backend: state LISTENING→SPEAKING, TTS speak()
Frontend: TTS_SPEAK mesajı → Web Speech Synthesis play
Kullanıcı: LIA konuşurken "LIA dur" → transcript
Backend: "lia" keyword + SPEAKING → BargeInDetected dispatch → state SPEAKING→LISTENING
Backend: tts.abort() → TTS_ABORT broadcast
Frontend: speechSynthesis.cancel() → animasyon LISTENING'e
```

### Backward Compatibility
- Mevcut senaryo replay (`/api/scenario/play`) untouched
- Mevcut 8 senaryo dosyaları opsiyonel `descriptionTr` field ile
- Mevcut UI bileşenleri: "Oynat" butonu + "Canlı Mod" butonu yan yana

---

## Delivery Checklist

- [ ] Faz 1: Signal + Transition (types.ts, transitions.ts)
- [ ] Faz 2: TTS abort (TTSService, MockTTSAdapter, ElevenLabsAdapter)
- [ ] Faz 3: Barge-in logic (server.ts processTranscriptSegment + AvatarBridge)
- [ ] Faz 4: `/api/live/start` endpoint
- [ ] Faz 5: `/api/scenarios` endpoint
- [ ] Faz 6: Frontend TTS_ABORT handler (useAvatarSocket, useSpeechSynthesis, App)
- [ ] Faz 7: UI (ScenarioSelector, Canlı Mod butonu, senaryo JSON'ları)
- [ ] Tüm testler geçer
- [ ] Manual test: senaryo seç → Canlı Mod → konuş → trigger → LIA speak → "LIA dur" → barge-in
- [ ] Dokumentasyon güncellemeleri (ADR vb.)
