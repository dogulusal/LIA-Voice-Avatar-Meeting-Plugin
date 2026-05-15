import { useEffect, useState } from "react";
import Lottie from "lottie-react";
import listeningAnim from "../assets/lottie/listening.json";
import speakingAnim from "../assets/lottie/speaking.json";
import thinkingAnim from "../assets/lottie/thinking.json";
import noteTakingAnim from "../assets/lottie/note-taking.json";

const animations: Record<string, unknown> = {
  LISTENING: listeningAnim,
  SPEAKING: speakingAnim,
  THINKING: thinkingAnim,
  NOTE_TAKING: noteTakingAnim,
  IDLE: listeningAnim,
};

export function Avatar({ state }: { state: string }) {
  const [current, setCurrent] = useState(state);
  const [previous, setPrevious] = useState<string | null>(null);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (state !== current) {
      setPrevious(current);
      setCurrent(state);
      setFading(true);
      const timer = setTimeout(() => setFading(false), 240);
      return () => clearTimeout(timer);
    }
  }, [state]);

  return (
    <div style={{ position: "relative", width: 200, height: 200 }}>
      {previous && fading && (
        <div style={{ position: "absolute", inset: 0, opacity: 0, transition: "opacity 240ms ease" }}>
          <Lottie animationData={animations[previous]} loop />
        </div>
      )}
      <div style={{ position: "absolute", inset: 0 }}>
        <Lottie animationData={animations[current]} loop />
      </div>
    </div>
  );
}
