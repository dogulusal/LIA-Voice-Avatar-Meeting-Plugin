interface LiveTranscriptProps {
  lines: string[];
}

export function LiveTranscript({ lines }: LiveTranscriptProps) {
  if (lines.length === 0) return null;

  return (
    <div style={{
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 12,
      padding: "12px 16px",
      maxHeight: 120,
      overflow: "auto",
    }}>
      <div style={{
        fontSize: 10,
        color: "#888",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 8,
      }}>
        🎙️ Canlı Transkript
      </div>
      {lines.slice(-5).map((line, i) => (
        <div key={i} style={{
          fontSize: 13,
          color: i === lines.length - 1 ? "#e0e0e0" : "#888",
          padding: "2px 0",
          transition: "color 0.3s ease",
        }}>
          {line}
        </div>
      ))}
    </div>
  );
}
