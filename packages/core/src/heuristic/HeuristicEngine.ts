import type { TranscriptSegment } from "../transcript/TranscriptSource";
import type { Signal } from "../state/types";

const THINKING_KEYWORDS = ["lia", "yapay zeka"];
const QUESTION_INDICATORS = ["?", "ne düşünüyorsun", "ne dersin", "nasıl", "ne yapmalıyız"];
const NOTE_TAKING_KEYWORDS = ["kararlaştırdık", "karar verdik", "yapacağız", "aksiyon", "takip edelim", "not alalım"];

export class HeuristicEngine {
  analyze(segment: TranscriptSegment): Signal | null {
    const text = segment.text.toLocaleLowerCase("tr-TR");
    const liaAddressed = THINKING_KEYWORDS.some((kw) => text.includes(kw));
    const hasQuestion = QUESTION_INDICATORS.some((q) => text.includes(q));
    if (liaAddressed && hasQuestion) return "ThinkingDetected";

    const hasDecision = NOTE_TAKING_KEYWORDS.some((kw) => text.includes(kw));
    if (hasDecision) return "NoteTakingDetected";

    return null;
  }
}
