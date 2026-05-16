import { useCallback, useEffect, useRef, useState } from "react";

// Pick the best female Turkish voice from available voices
function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  // Priority 1: Microsoft Emel (Turkish, female, natural)
  const emel = voices.find(v => /emel/i.test(v.name));
  if (emel) return emel;

  // Priority 2: Any Turkish voice with "female" or "kadın" hint
  const trFemale = voices.find(v => v.lang.startsWith("tr") && /female|kadın|woman/i.test(v.name));
  if (trFemale) return trFemale;

  // Priority 3: Google Türkçe (usually female-sounding)
  const google = voices.find(v => v.lang.startsWith("tr") && /google/i.test(v.name));
  if (google) return google;

  // Priority 4: Any Turkish voice that is NOT explicitly male
  const trNonMale = voices.find(v => v.lang.startsWith("tr") && !/tolga|erkek|male/i.test(v.name));
  if (trNonMale) return trNonMale;

  // Priority 5: Any Turkish voice at all
  const trAny = voices.find(v => v.lang.startsWith("tr"));
  if (trAny) return trAny;

  // Priority 6: English female
  const enFemale = voices.find(v => v.lang.startsWith("en") && /female|woman|zira|hazel|jenny/i.test(v.name));
  if (enFemale) return enFemale;

  return voices[0] ?? null;
}

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const analyserIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Simulate audio level from speech synthesis (no direct amplitude access)
  const simulateAudioLevel = useCallback(() => {
    if (analyserIntervalRef.current) clearInterval(analyserIntervalRef.current);

    analyserIntervalRef.current = setInterval(() => {
      // Generate natural-looking amplitude variation
      const base = 0.3 + Math.random() * 0.4;
      const spike = Math.random() > 0.7 ? Math.random() * 0.3 : 0;
      setAudioLevel(Math.min(1, base + spike));
    }, 100);
  }, []);

  const stopSimulation = useCallback(() => {
    if (analyserIntervalRef.current) {
      clearInterval(analyserIntervalRef.current);
      analyserIntervalRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) {
      console.warn("Speech synthesis not supported");
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "tr-TR";
    utterance.rate = 0.92;
    utterance.volume = 1;

    // Get latest voices and pick best female voice
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) voicesRef.current = voices;
    const chosenVoice = pickFemaleVoice(voicesRef.current);

    if (chosenVoice) {
      utterance.voice = chosenVoice;
      // Use significantly higher pitch for male voices to sound feminine
      const isMale = /tolga|erkek|male/i.test(chosenVoice.name);
      utterance.pitch = isMale ? 1.6 : 1.2;
      utterance.rate = isMale ? 0.88 : 0.92;
      console.log(`[LIA TTS] Using voice: "${chosenVoice.name}" (${chosenVoice.lang}) pitch=${utterance.pitch} male=${isMale}`);
    } else {
      utterance.pitch = 1.5;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      simulateAudioLevel();
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      stopSimulation();
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      stopSimulation();
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [simulateAudioLevel, stopSimulation]);

  const cancel = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    stopSimulation();
  }, [stopSimulation]);

  // Load voices on mount and cache them
  useEffect(() => {
    if ("speechSynthesis" in window) {
      const loadVoices = () => {
        const v = window.speechSynthesis.getVoices();
        if (v.length > 0) {
          voicesRef.current = v;
          const chosen = pickFemaleVoice(v);
          console.log(`[LIA TTS] ${v.length} voices loaded. Selected: "${chosen?.name}" (${chosen?.lang})`);
          console.log(`[LIA TTS] Turkish voices:`, v.filter(voice => voice.lang.startsWith("tr")).map(voice => voice.name));
        }
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      cancel();
    };
  }, [cancel]);

  return { speak, cancel, isSpeaking, audioLevel };
}
