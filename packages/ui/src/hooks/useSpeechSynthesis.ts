import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const analyserIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
    utterance.rate = 0.95;
    utterance.pitch = 1.1;
    utterance.volume = 1;

    // Try to find a good Turkish voice
    const voices = window.speechSynthesis.getVoices();
    const turkishVoice = voices.find(v => v.lang.startsWith("tr")) 
      ?? voices.find(v => v.lang.startsWith("en") && v.name.includes("Female"))
      ?? voices[0];
    
    if (turkishVoice) {
      utterance.voice = turkishVoice;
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

  // Load voices on mount
  useEffect(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    return () => {
      cancel();
    };
  }, [cancel]);

  return { speak, cancel, isSpeaking, audioLevel };
}
