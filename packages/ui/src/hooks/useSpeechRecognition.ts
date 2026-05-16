import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

export function useSpeechRecognition(onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef<any>(null);
  const callbackRef = useRef(onTranscript);
  callbackRef.current = onTranscript;

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSupported(!!SpeechRecognition);
  }, []);

  const start = useCallback(async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Tarayıcı SpeechRecognition API desteklemiyor.");
      return;
    }

    setError(null);

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setError("Mikrofon izni verilmedi. Tarayıcıdan mikrofonu izinli hale getir.");
        return;
      }
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "tr-TR";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setError(null);
      setIsListening(true);
      setInterimText("");
      console.log("[LIA Mic] Recognition started");
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
      // Auto-restart if we didn't manually stop
      if (recognitionRef.current === recognition) {
        try {
          recognition.start();
        } catch {
          // already started or disposed
        }
      }
    };
    recognition.onerror = (e: any) => {
      if (e.error !== "no-speech" && e.error !== "aborted") {
        console.warn("Speech recognition error:", e.error);
      }

      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Mikrofon izni engellendi. Site izinlerinden mikrofonu aç.");
        recognition.onend = null;
        recognitionRef.current = null;
        setIsListening(false);
      }

      if (e.error === "audio-capture") {
        setError("Mikrofon cihazı bulunamadı veya kullanılamıyor.");
        recognition.onend = null;
        recognitionRef.current = null;
        setIsListening(false);
      }
    };
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (result.isFinal) {
          if (text) {
            console.log("[LIA Mic] Final:", text);
            setInterimText("");
            callbackRef.current(text);
          }
        } else if (text) {
          interim = text;
        }
      }
      if (interim) {
        setInterimText(interim);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setError("Mikrofon başlatılamadı. Sayfayı yenileyip tekrar dene.");
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onend = null;
      recognition.stop();
    }
    setIsListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
    } else {
      void start();
    }
  }, [isListening, start, stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  return { isListening, supported, start, stop, toggle, error, interimText };
}
