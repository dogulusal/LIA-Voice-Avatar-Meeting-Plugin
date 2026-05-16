# Design: Mikrofon Live Mode + Barge-in + Senaryo Açıklamaları

**Tarih:** 2026-05-15  
**Durum:** Onaylandı  
**Yaklaşım:** Minimal Refactor (Yaklaşım A)

---

## Kapsam

1. **Mikrofon + Live Mode**: Senaryo seçilip "Canlı Mod" başlatıldığında transcript replay olmadan mikrofon üzerinden canlı tetikleme
2. **Barge-in (İsimle Kesme)**: LIA konuşurken "LIA" adıyla çağrıldığında TTS kesilir ve LISTENING state'e geçilir
3. **Senaryo Açıklamaları**: UI'da her senaryonun Türkçe açıklaması gösterilir

---

## Bölüm 1: Mikrofon + Live Mode

### Problem
Mikrofon kodu (`useSpeechRecognition`) mevcut ve çalışıyor. Canlı transcript WebSocket ile backend'e ulaşıyor. Ancak:
- Senaryo Oynat'a basmadan `meetingTopic` boş kalır
- Kullanıcı senaryo replay'den bağımsız canlı konuşma yapamaz
- State machine IDLE'dan çıkış için `TriggerMatched` gerekli — bu kısmı sorunsuz çalışıyor ama UX akışı karmaşık

### Değişiklikler

#### 1.1 Yeni Sinyal: `MicActivated`
- **Dosya:** `packages/core/src/state/types.ts`
- `Signal` union'ına `"MicActivated"` eklenir

#### 1.2 Yeni Transition: IDLE → LISTENING
- **Dosya:** `packages/core/src/state/transitions.ts`
- `{ from: "IDLE", signal: "MicActivated", to: "LISTENING" }` eklenir

#### 1.3 Yeni Endpoint: `POST /api/live/start`
- **Dosya:** `packages/core/src/server.ts`
- Body: `{ scenario: string }`
- Senaryo dosyasından `meetingTopic` alınır
- Mevcut transcript source durdurulur, store temizlenir
- `sm.dispatch("MicActivated")` → IDLE→LISTENING
- Transcript replay BAŞLATILMAZ
- **Error Handling:**
  - `400 Bad Request`: scenario parametresi boş/eksik veya format geçersiz
  - `404 Not Found`: scenario dosyası (`packages/scenarios/{scenario}.json`) bulunamazsa
  - **Response (başarı):** `{ ok: true, scenario: "04-question-to-lia", meetingTopic: "Technical debt analysis" }`
  - **Response (hata):** `{ ok: false, error: "Scenario not found" }` veya `{ ok: false, error: "Invalid scenario format" }`
- Frontend'de error durumunda status mesajı gösterilir ve mikrofon açılmaz

#### 1.4 UI: "Canlı Mod" Butonu
- **Dosya:** `packages/ui/src/App.tsx`
- "Oynat" butonunun yanına "🎙️ Canlı Mod" butonu eklenir
- Senaryo seçilmiş olmalı (toplantı konusu için)
- Tıklandığında:
  1. `POST /api/live/start` çağrılır
  2. Mikrofon otomatik açılır (`toggleMic()`)
  3. Status: "Canlı mod başlatıldı — dinleniyor..."

### Akış
```
Kullanıcı senaryo seçer → "Canlı Mod" tıklar
  → POST /api/live/start { scenario: "04-question-to-lia" }
  → Backend: meetingTopic set, state IDLE→LISTENING
  → Frontend: mikrofon otomatik açılır
  → Kullanıcı konuşur → Web Speech API → transcript → WebSocket → backend
  → processTranscriptSegment: trigger algılanırsa → SPEAKING → TTS
```

---

## Bölüm 2: Barge-in (İsimle Kesme)

### Problem
ADR-007 DROP politikası: LIA konuşurken (SPEAKING) gelen tüm transkript görmezden geliniyor. Kullanıcı LIA'yı durduramıyor.

### Değişiklikler

#### 2.1 Yeni Sinyal: `BargeInDetected`
- **Dosya:** `packages/core/src/state/types.ts`
- `Signal` union'ına `"BargeInDetected"` eklenir

#### 2.2 Yeni Transition: SPEAKING → LISTENING
- **Dosya:** `packages/core/src/state/transitions.ts`
- `{ from: "SPEAKING", signal: "BargeInDetected", to: "LISTENING" }` eklenir

#### 2.3 Barge-in Algılama
- **Dosya:** `packages/core/src/server.ts` — `processTranscriptSegment` fonksiyonu
- Eğer `sm.getState() === "SPEAKING"` ve transcript'te `"lia"` kelimesi **kelime sınırıyla** algılanırsa (`/\blia\b/i` regex):
  1. `sm.dispatch("BargeInDetected")` → state SPEAKING→LISTENING **(önce dispatch)**
  2. `currentTTSRequestId = null` → sonraki abort'un `end` event'i ignore edilir
  3. `tts.abort()` → TTS durur, emit edilen `end` event'inde requestId eşleşmez → handler atlanır
  4. `bridge.broadcastTTSAbort()` — frontend'e kesme mesajı
  5. `bridge.broadcastState(sm.getState())`
- **Not:** Sıralama kritik — önce dispatch, sonra abort. Aksi halde `TTSEnded` sinyali yarış koşulu yaratır.
- Barge-in sonrası 2 saniyelik cooldown uygulanır (Context'e `lastBargeInTs` eklenir)

#### 2.4 TTS Abort Desteği
- **Dosya:** `packages/core/src/tts/TTSService.ts`
- `abort()` metodu: mevcut isteği iptal eder, `end` event'i emit eder
- **Dosya:** `packages/core/src/tts/MockTTSAdapter.ts` — abort desteği
- **Dosya:** `packages/core/src/tts/ElevenLabsAdapter.ts` — abort desteği (AbortController)

#### 2.5 Frontend TTS Kesme
- **Dosya:** `packages/ui/src/hooks/useSpeechSynthesis.ts`
- `TTS_ABORT` WebSocket mesajı geldiğinde `speechSynthesis.cancel()` çağrılır
- **Dosya:** `packages/ui/src/hooks/useAvatarSocket.ts`
- `TTS_ABORT` mesaj handler'ı eklenir

#### 2.6 AvatarBridge: broadcastTTSAbort
- **Dosya:** `packages/core/src/ws/AvatarBridge.ts`
- `broadcastTTSAbort()` metodu: tüm bağlı client'lara `{ type: "TTS_ABORT" }` gönderir

### Akış
```
LIA konuşuyor (SPEAKING state)
  → Kullanıcı: "LIA dur bir dakika" (mikrofon veya manual input)
  → processTranscriptSegment: state==SPEAKING + /\blia\b/i regex eşleşti
  → sm.dispatch("BargeInDetected") → SPEAKING→LISTENING (önce state geçişi)
  → currentTTSRequestId = null
  → tts.abort() → TTS durur (end event'i ignore edilir)
  → bridge.broadcastTTSAbort() → frontend speechSynthesis.cancel()
  → bridge.broadcastState("LISTENING")
  → Avatar: LISTENING animasyonuna geçer
```

---

## Bölüm 3: Senaryo Açıklamaları UI

### Problem
Dropdown'da sadece dosya adları var. Kullanıcı neyi test ettiğini bilmiyor.

### Değişiklikler

#### 3.1 Yeni Endpoint: `GET /api/scenarios`
- **Dosya:** `packages/core/src/server.ts`
- Scenarios klasörünü tarar, her dosyadan `name` ve `description` çeker
- Response: `{ scenarios: [{ id: "01-happy-path", name: "...", description: "..." }, ...] }`

#### 3.2 ScenarioSelector Güncelleme
- **Dosya:** `packages/ui/src/components/ScenarioSelector.tsx`
- Backend'den senaryo listesini fetch eder
- Dropdown'da `name` gösterilir
- Seçildiğinde altında `description` Türkçe açıklama olarak gösterilir

#### 3.3 Türkçe Açıklamalar
Senaryo JSON dosyalarına `descriptionTr` alanı eklenir veya mevcut `description` Türkçeye çevrilir:

| ID | Türkçe Açıklama |
|----|----------------|
| 01 | Normal toplantı akışı: tetikleme → selamlama → soru → karar |
| 02 | Tetik cümlesi yok — LIA sessiz kalmalı |
| 03 | Tetik 15. saniyede geliyor — geç aktivasyon testi |
| 04 | LIA'ya direkt soru yöneltme |
| 05 | Karar alınması ve aksiyon atama |
| 06 | TTS hatası durumunda davranış |
| 07 | Yazım hatalı tetik — fuzzy eşleşme testi |
| 08 | Art arda tetikler — cooldown koruması testi |

---

## Etkilenen Dosyalar Özeti

| Dosya | Değişiklik |
|-------|-----------|
| `packages/core/src/state/types.ts` | `MicActivated`, `BargeInDetected` sinyalleri |
| `packages/core/src/state/transitions.ts` | 2 yeni transition |
| `packages/core/src/server.ts` | `/api/live/start`, `/api/scenarios` endpoint + barge-in logic |
| `packages/core/src/tts/TTSService.ts` | `abort()` metodu |
| `packages/core/src/tts/MockTTSAdapter.ts` | abort desteği |
| `packages/core/src/tts/ElevenLabsAdapter.ts` | abort desteği |
| `packages/core/src/ws/AvatarBridge.ts` | `broadcastTTSAbort()` |
| `packages/ui/src/App.tsx` | Canlı Mod butonu |
| `packages/ui/src/hooks/useAvatarSocket.ts` | TTS_ABORT handler |
| `packages/ui/src/hooks/useSpeechSynthesis.ts` | cancel() desteği |
| `packages/ui/src/components/ScenarioSelector.tsx` | Açıklama gösterimi |
| `packages/scenarios/*.json` | `descriptionTr` alanı |

---

## Test Stratejisi

- Mevcut 8 senaryo replay testleri çalışmaya devam etmeli
- Yeni testler:
  - `MicActivated` sinyali ile IDLE→LISTENING geçişi
  - `BargeInDetected` ile SPEAKING→LISTENING geçişi
  - `TTSService.abort()` çağrıldığında `end` event emit edilmesi
  - Barge-in algılama: "lia" kelimesi SPEAKING state'inde → dispatch
  - `/api/live/start` endpoint: senaryo topic set + state geçişi
  - `/api/scenarios` endpoint: doğru liste dönüşü

---

## Kapsam Dışı
- LLM entegrasyonu / gerçek NLU (gelecek iterasyon)
- Server-side ASR (Web Speech API yeterli prototip için)
- Multi-user speaker identification
