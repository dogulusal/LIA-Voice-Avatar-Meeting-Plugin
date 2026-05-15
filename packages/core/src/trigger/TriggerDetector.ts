import { TRIGGERS } from "./triggers.config";
import { bestFuzzyScore } from "./fuzzy";

export type TriggerResult = {
  matched: boolean;
  phrase: string | null;
  confidence: number;
  strategy: "none" | "exact" | "fuzzy";
};

const FUZZY_THRESHOLD = 0.78;

export function detectTrigger(text: string): TriggerResult {
  const cleaned = text.toLocaleLowerCase("tr-TR").trim();

  for (const phrase of TRIGGERS) {
    if (cleaned.includes(phrase)) {
      return { matched: true, phrase, confidence: 1, strategy: "exact" };
    }
  }

  const best = bestFuzzyScore(cleaned, TRIGGERS);
  if (best.score >= FUZZY_THRESHOLD) {
    return { matched: true, phrase: best.phrase, confidence: best.score, strategy: "fuzzy" };
  }

  return { matched: false, phrase: null, confidence: 0, strategy: "none" };
}
