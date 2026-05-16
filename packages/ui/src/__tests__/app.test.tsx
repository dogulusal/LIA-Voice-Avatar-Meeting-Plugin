// @vitest-environment jsdom
import { describe, expect, it, vi, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../App";

// Mock canvas for jsdom
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    scale: vi.fn(),
    set globalAlpha(_: number) {},
    set strokeStyle(_: string) {},
    set fillStyle(_: string) {},
    set lineWidth(_: number) {},
  });
});

vi.mock("../hooks/useAvatarSocket", () => ({
  useAvatarSocket: () => ({ state: "IDLE", events: [], connected: true, pendingTTS: null, clearPendingTTS: () => {}, sendLiveTranscript: () => {} }),
}));

vi.mock("../hooks/useSpeechSynthesis", () => ({
  useSpeechSynthesis: () => ({ speak: () => {}, cancel: () => {}, isSpeaking: false, audioLevel: 0 }),
}));

vi.mock("../hooks/useSpeechRecognition", () => ({
  useSpeechRecognition: () => ({ isListening: false, supported: true, start: () => {}, stop: () => {}, toggle: () => {} }),
}));

vi.mock("lottie-react", () => ({
  default: () => <div data-testid="lottie" />,
}));

describe("App", () => {
  it("renders scenario selector and avatar", () => {
    render(<App />);
    expect(screen.getByText(/LIA Voice Avatar/i)).toBeInTheDocument();
    expect(screen.getByText(/Bekleniyor/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Oynat/i })).toBeInTheDocument();
  });

  it("renders manual live transcript controls for microphone fallback", () => {
    render(<App />);
    expect(screen.getAllByPlaceholderText(/Canlı transcript test metni/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Canlı Metin Gönder/i }).length).toBeGreaterThan(0);
  });
});
