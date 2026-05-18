import { useEffect, useRef, useMemo } from "react";

type AvatarState = "IDLE" | "LISTENING" | "SPEAKING" | "THINKING" | "NOTE_TAKING";

interface AvatarSceneProps {
  state: string;
  isSpeaking: boolean;
  audioLevel: number; // 0-1
  isFarewell?: boolean;
}

const STATE_GLOW: Record<string, string> = {
  IDLE: "rgba(100,100,150,0.3)",
  LISTENING: "rgba(29,158,117,0.5)",
  SPEAKING: "rgba(83,74,183,0.6)",
  THINKING: "rgba(186,117,23,0.5)",
  NOTE_TAKING: "rgba(216,90,48,0.5)",
};

const STATE_LABELS: Record<string, string> = {
  IDLE: "Bekleniyor",
  LISTENING: "Dinliyor",
  SPEAKING: "Konuşuyor",
  THINKING: "Düşünüyor",
  NOTE_TAKING: "Not Alıyor",
};

// Neural particle effect on canvas
function useNeuralParticles(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  state: string,
  audioLevel: number
) {
  const animFrameRef = useRef<number>(0);
  const particlesRef = useRef<Array<{
    x: number; y: number; vx: number; vy: number; size: number; alpha: number; color: string;
  }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * 2;
      canvas.height = canvas.offsetHeight * 2;
      ctx.scale(2, 2);
    };
    resize();

    const w = () => canvas.offsetWidth;
    const h = () => canvas.offsetHeight;

    // Initialize particles
    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 80; i++) {
        particlesRef.current.push({
          x: Math.random() * w(),
          y: Math.random() * h(),
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: Math.random() * 2 + 0.5,
          alpha: Math.random() * 0.5 + 0.1,
          color: `hsl(${200 + Math.random() * 60}, 70%, 60%)`,
        });
      }
    }

    let running = true;

    function draw() {
      if (!running || !ctx) return;

      const width = w();
      const height = h();

      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      const speedMultiplier = state === "SPEAKING" ? 1.5 + audioLevel * 2 : state === "THINKING" ? 1.2 : 0.6;

      // Update and draw particles
      for (const p of particles) {
        p.x += p.vx * speedMultiplier;
        p.y += p.vy * speedMultiplier;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + audioLevel * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * (0.5 + audioLevel * 0.5);
        ctx.fill();
      }

      // Draw connections
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = state === "SPEAKING" ? "#a78bfa" : state === "THINKING" ? "#f59e0b" : "#67e8f9";
      ctx.lineWidth = 0.5;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 80) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.globalAlpha = 0.15 * (1 - dist / 80);
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      animFrameRef.current = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [canvasRef, state, audioLevel]);
}

export function AvatarScene({ state, isSpeaking, audioLevel, isFarewell = false }: AvatarSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useNeuralParticles(canvasRef, state, audioLevel);

  const glowColor = STATE_GLOW[state] ?? STATE_GLOW.IDLE;
  const label = STATE_LABELS[state] ?? state;

  // Mouth animation based on audio level when speaking
  const mouthOpen = isSpeaking ? 4 + audioLevel * 12 : 0;

  // Breathing animation class
  const breathingClass = state === "IDLE" ? "avatar-breathing" : "";
  const speakingClass = isSpeaking ? "avatar-speaking" : "";
  const thinkingClass = state === "THINKING" ? "avatar-thinking" : "";
  const listeningNodClass = state === "LISTENING" ? "avatar-listening-nod" : "";

  return (
    <div style={{
      position: "relative",
      width: 360,
      height: 420,
      borderRadius: 20,
      overflow: "hidden",
      background: "linear-gradient(145deg, #0a0a1a, #1a1a2e, #0f0f23)",
      boxShadow: `0 0 60px ${glowColor}, 0 0 120px ${glowColor}`,
      transition: "box-shadow 0.5s ease",
    }}>
      {/* Neural particle background */}
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 0,
        }}
      />

      {/* Avatar container */}
      <div
        className={`${breathingClass} ${speakingClass} ${thinkingClass} ${listeningNodClass}`}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1,
        }}
      >
        {/* Avatar head/face */}
        <div style={{
          position: "relative",
          width: 160,
          height: 200,
        }}>
          {/* Head */}
          <div style={{
            width: 140,
            height: 170,
            margin: "0 auto",
            background: "linear-gradient(180deg, #f5d6c3, #e8c4a8)",
            borderRadius: "50% 50% 45% 45%",
            position: "relative",
            boxShadow: `0 0 30px ${glowColor}`,
            transition: "box-shadow 0.3s ease",
          }}>
            {/* Hair */}
            <div style={{
              position: "absolute",
              top: -10,
              left: -15,
              right: -15,
              height: 100,
              background: "linear-gradient(180deg, #5a3825, #8b6042)",
              borderRadius: "50% 50% 30% 30%",
              zIndex: -1,
            }} />
            <div style={{
              position: "absolute",
              top: 20,
              left: -20,
              width: 30,
              height: 120,
              background: "linear-gradient(180deg, #5a3825, #8b6042)",
              borderRadius: "0 0 40% 40%",
              zIndex: 2,
            }} />
            <div style={{
              position: "absolute",
              top: 20,
              right: -20,
              width: 30,
              height: 120,
              background: "linear-gradient(180deg, #5a3825, #8b6042)",
              borderRadius: "0 0 40% 40%",
              zIndex: 2,
            }} />

            {/* Eyes */}
            <div style={{
              position: "absolute",
              top: 60,
              left: 25,
              display: "flex",
              gap: 30,
            }}>
              {/* Left eye */}
              <div className="avatar-eye" style={{
                width: 28,
                height: state === "THINKING" ? 10 : 18,
                background: "white",
                borderRadius: "50%",
                position: "relative",
                overflow: "hidden",
                transition: "height 0.3s ease",
              }}>
                <div style={{
                  width: 14,
                  height: 14,
                  background: "#2d1b0e",
                  borderRadius: "50%",
                  position: "absolute",
                  top: state === "THINKING" ? -2 : 2,
                  left: state === "LISTENING" ? 10 : 7,
                  transition: "left 0.3s ease, top 0.3s ease",
                }}>
                  <div style={{
                    width: 4,
                    height: 4,
                    background: "white",
                    borderRadius: "50%",
                    position: "absolute",
                    top: 2,
                    left: 3,
                  }} />
                </div>
              </div>
              {/* Right eye */}
              <div className="avatar-eye" style={{
                width: 28,
                height: state === "THINKING" ? 10 : 18,
                background: "white",
                borderRadius: "50%",
                position: "relative",
                overflow: "hidden",
                transition: "height 0.3s ease",
              }}>
                <div style={{
                  width: 14,
                  height: 14,
                  background: "#2d1b0e",
                  borderRadius: "50%",
                  position: "absolute",
                  top: state === "THINKING" ? -2 : 2,
                  left: state === "LISTENING" ? 10 : 7,
                  transition: "left 0.3s ease, top 0.3s ease",
                }}>
                  <div style={{
                    width: 4,
                    height: 4,
                    background: "white",
                    borderRadius: "50%",
                    position: "absolute",
                    top: 2,
                    left: 3,
                  }} />
                </div>
              </div>
            </div>

            {/* Eyebrows */}
            <div style={{
              position: "absolute",
              top: state === "THINKING" ? 46 : 48,
              left: 25,
              display: "flex",
              gap: 30,
              transition: "top 0.3s ease",
            }}>
              <div style={{
                width: 30,
                height: 4,
                background: "#5a3825",
                borderRadius: 3,
                transform: state === "THINKING" ? "rotate(-8deg)" : "rotate(-3deg)",
                transition: "transform 0.3s ease",
              }} />
              <div style={{
                width: 30,
                height: 4,
                background: "#5a3825",
                borderRadius: 3,
                transform: state === "THINKING" ? "rotate(8deg)" : "rotate(3deg)",
                transition: "transform 0.3s ease",
              }} />
            </div>

            {/* Nose */}
            <div style={{
              position: "absolute",
              top: 85,
              left: "50%",
              transform: "translateX(-50%)",
              width: 12,
              height: 16,
              background: "linear-gradient(180deg, transparent, rgba(180,140,110,0.3))",
              borderRadius: "0 0 50% 50%",
            }} />

            {/* Mouth */}
            <div style={{
              position: "absolute",
              top: 115,
              left: "50%",
              transform: "translateX(-50%)",
              width: isSpeaking ? 24 + audioLevel * 8 : 30,
              height: mouthOpen || 6,
              background: isSpeaking ? "#c0392b" : "#d4826a",
              borderRadius: isSpeaking ? "40% 40% 50% 50%" : "0 0 50% 50%",
              transition: "width 0.1s ease, height 0.1s ease, background 0.2s ease, border-radius 0.1s ease",
              overflow: "hidden",
            }}>
              {isSpeaking && mouthOpen > 8 && (
                <div style={{
                  position: "absolute",
                  bottom: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "70%",
                  height: "40%",
                  background: "#e74c3c",
                  borderRadius: "0 0 50% 50%",
                }} />
              )}
            </div>

            {/* Blush when speaking */}
            {isSpeaking && (
              <>
                <div style={{
                  position: "absolute",
                  top: 95,
                  left: 10,
                  width: 22,
                  height: 12,
                  background: "rgba(255,150,150,0.25)",
                  borderRadius: "50%",
                }} />
                <div style={{
                  position: "absolute",
                  top: 95,
                  right: 10,
                  width: 22,
                  height: 12,
                  background: "rgba(255,150,150,0.25)",
                  borderRadius: "50%",
                }} />
              </>
            )}
          </div>

          {/* Neck */}
          <div style={{
            width: 40,
            height: 20,
            background: "linear-gradient(180deg, #e8c4a8, #d4a882)",
            margin: "-5px auto 0",
            borderRadius: "0 0 20% 20%",
          }} />

          {/* Shoulders/Body */}
          <div style={{
            width: 180,
            height: 60,
            background: "linear-gradient(180deg, #1a1a3e, #2d2d5e)",
            margin: "-5px auto 0",
            borderRadius: "40% 40% 0 0",
            position: "relative",
          }}>
            {/* Collar */}
            <div style={{
              position: "absolute",
              top: 5,
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "15px solid transparent",
              borderRight: "15px solid transparent",
              borderTop: "20px solid #e8c4a8",
            }} />
          </div>
        </div>

        {/* Note-taking hand animation */}
        {state === "NOTE_TAKING" && (
          <div className="note-taking-hand" style={{
            position: "absolute",
            bottom: 70,
            right: 80,
            fontSize: 28,
          }}>
            📝
          </div>
        )}

        {/* Waving hand on farewell */}
        {isFarewell && (
          <div className="wave-hand" style={{
            position: "absolute",
            bottom: 55,
            right: 65,
            fontSize: 32,
            transformOrigin: "70% 70%",
          }}>
            👋
          </div>
        )}
      </div>

      {/* State indicator ring */}
      <div style={{
        position: "absolute",
        bottom: 15,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 16px",
        background: "rgba(0,0,0,0.6)",
        borderRadius: 20,
        backdropFilter: "blur(10px)",
        border: `1px solid ${glowColor}`,
        zIndex: 2,
      }}>
        <div style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: glowColor,
          boxShadow: `0 0 8px ${glowColor}`,
        }} className={isSpeaking || state === "THINKING" || state === "NOTE_TAKING" ? "pulse-dot" : state === "LISTENING" ? "listening-dot" : ""} />
        <span style={{
          color: "#e0e0e0",
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 1,
          textTransform: "uppercase",
        }}>{label}</span>
      </div>

      {/* Audio visualizer when speaking */}
      {isSpeaking && (
        <div style={{
          position: "absolute",
          bottom: 50,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 3,
          alignItems: "flex-end",
          height: 30,
          zIndex: 2,
        }}>
          {Array.from({ length: 7 }).map((_, i) => {
            const barHeight = 5 + Math.random() * audioLevel * 25;
            return (
              <div
                key={i}
                style={{
                  width: 3,
                  height: barHeight,
                  background: `linear-gradient(180deg, ${glowColor}, rgba(255,255,255,0.3))`,
                  borderRadius: 2,
                  transition: "height 0.1s ease",
                }}
              />
            );
          })}
        </div>
      )}

      {/* Listening indicator - sound wave rings */}
      {state === "LISTENING" && !isSpeaking && (
        <div style={{
          position: "absolute",
          bottom: 50,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 4,
          zIndex: 2,
        }}>
          <div className="listening-wave" style={{
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="listening-bar"
                style={{
                  width: 3,
                  height: 8,
                  background: "rgba(29,158,117,0.8)",
                  borderRadius: 2,
                  animationDelay: `${i * 0.15}s`,
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 14, marginLeft: 4 }}>👂</span>
        </div>
      )}

      {/* Thinking indicator - thought dots (above head) */}
      {state === "THINKING" && (
        <div style={{
          position: "absolute",
          top: 12,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 6,
          zIndex: 2,
          padding: "5px 14px",
          background: "rgba(186,117,23,0.2)",
          borderRadius: 16,
          border: "1px solid rgba(186,117,23,0.4)",
        }}>
          <span style={{ fontSize: 16 }}>💭</span>
          <div className="thinking-dots" style={{ display: "flex", gap: 4 }}>
            <div className="thinking-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b", animationDelay: "0s" }} />
            <div className="thinking-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b", animationDelay: "0.3s" }} />
            <div className="thinking-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b", animationDelay: "0.6s" }} />
          </div>
        </div>
      )}

      {/* Note-taking indicator */}
      {state === "NOTE_TAKING" && (
        <div style={{
          position: "absolute",
          bottom: 50,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 6,
          zIndex: 2,
        }}>
          <span className="note-icon" style={{ fontSize: 18 }}>✍️</span>
        </div>
      )}

      <style>{`
        .avatar-breathing {
          animation: breathe 3s ease-in-out infinite;
        }
        .avatar-speaking {
          animation: speakPulse 0.5s ease-in-out infinite alternate;
        }
        .avatar-thinking {
          animation: thinkSway 2s ease-in-out infinite;
        }
        .avatar-eye {
          animation: blink 4s ease-in-out infinite;
        }
        .note-taking-hand {
          animation: writeNote 1s ease-in-out infinite;
        }
        .avatar-listening-nod {
          animation: listenNod 3s ease-in-out infinite;
        }
        .wave-hand {
          animation: waveHand 0.8s ease-in-out infinite;
        }
        .pulse-dot {
          animation: pulseDot 1s ease-in-out infinite;
        }
        .listening-dot {
          animation: listenPulse 1.5s ease-in-out infinite;
        }
        .listening-bar {
          animation: listenBar 1.2s ease-in-out infinite;
        }
        .thinking-dot {
          animation: thinkDot 1.4s ease-in-out infinite;
        }
        .note-icon {
          animation: noteWrite 0.8s ease-in-out infinite;
        }

        @keyframes breathe {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes speakPulse {
          0% { transform: scale(1); }
          100% { transform: scale(1.005); }
        }
        @keyframes thinkSway {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-1deg); }
          75% { transform: rotate(1deg); }
        }
        @keyframes blink {
          0%, 45%, 55%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.1); }
        }
        @keyframes writeNote {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(5px, -2px) rotate(5deg); }
          50% { transform: translate(10px, 0) rotate(0deg); }
          75% { transform: translate(5px, 2px) rotate(-5deg); }
        }
        @keyframes listenNod {
          0%, 40%, 100% { transform: translateY(0) rotate(0deg); }
          45% { transform: translateY(4px) rotate(2deg); }
          50% { transform: translateY(0) rotate(0deg); }
          55% { transform: translateY(3px) rotate(1deg); }
          60% { transform: translateY(0) rotate(0deg); }
        }
        @keyframes waveHand {
          0% { transform: rotate(0deg); }
          15% { transform: rotate(14deg); }
          30% { transform: rotate(-8deg); }
          45% { transform: rotate(14deg); }
          60% { transform: rotate(-4deg); }
          75% { transform: rotate(10deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes pulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.5); }
        }
        @keyframes listenPulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.3); }
        }
        @keyframes listenBar {
          0%, 100% { height: 4px; opacity: 0.4; }
          50% { height: 16px; opacity: 1; }
        }
        @keyframes thinkDot {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-4px); }
        }
        @keyframes noteWrite {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-10deg); }
          75% { transform: rotate(10deg); }
        }
      `}</style>
    </div>
  );
}
