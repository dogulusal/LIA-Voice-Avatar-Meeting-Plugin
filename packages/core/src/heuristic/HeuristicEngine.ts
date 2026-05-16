import type { TranscriptSegment } from "../transcript/TranscriptSource";
import type { Signal } from "../state/types";

const LIA_KEYWORDS = ["lia", "yapay zeka", "asistan"];

// Direct question phrases that trigger thinking even without "lia" prefix
const DIRECT_THINKING_PHRASES = [
  "ne düşünüyorsun",
  "ne dersin",
  "ne yapmalıyız",
  "ne önerirsin",
  "fikrin ne",
  "bize yardım et",
  "analiz et",
  "değerlendir",
  "yorumla",
  "öner",
  "düşün",
];

// Question indicators (only trigger when combined with LIA address)
const QUESTION_INDICATORS = [
  "?",
  "nasıl",
  "sence",
  "nedir",
  "ne zaman",
];

const NOTE_TAKING_KEYWORDS = [
  "kararlaştırdık",
  "karar verdik",
  "yapacağız",
  "aksiyon",
  "takip edelim",
  "not alalım",
  "bunu not al",
  "not al",
  "kaydet",
  "özetleyelim",
  "sonuç olarak",
  "madde olarak",
  "görev olarak",
  "sorumlu",
  "deadline",
  "tarih belirledik",
  "toplantı notu",
];

const MEETING_END_KEYWORDS = [
  "toplantıyı bitirebiliriz",
  "toplantıyı bitir",
  "toplantı bitti",
  "toplantıyı kapatalım",
  "toplantıyı sonlandır",
  "artık bitirebiliriz",
  "kapatabiliriz",
  "bitirdik",
  "hepsi bu kadar",
  "bu kadar yeter",
];

export class HeuristicEngine {
  analyze(segment: TranscriptSegment): Signal | null {
    const text = segment.text.toLocaleLowerCase("tr-TR");

    // Meeting end check first (highest priority)
    const isMeetingEnd = MEETING_END_KEYWORDS.some((kw) => text.includes(kw));
    if (isMeetingEnd) return "MeetingEndDetected";

    // Note-taking check (higher priority — concrete decisions)
    const hasDecision = NOTE_TAKING_KEYWORDS.some((kw) => text.includes(kw));
    if (hasDecision) return "NoteTakingDetected";

    // Direct thinking phrases trigger without needing "lia" prefix
    const directThinking = DIRECT_THINKING_PHRASES.some((p) => text.includes(p));
    if (directThinking) return "ThinkingDetected";

    // LIA addressed + question indicator also triggers thinking
    const liaAddressed = LIA_KEYWORDS.some((kw) => text.includes(kw));
    const hasQuestion = QUESTION_INDICATORS.some((q) => text.includes(q));
    if (liaAddressed && hasQuestion) return "ThinkingDetected";

    return null;
  }
}
