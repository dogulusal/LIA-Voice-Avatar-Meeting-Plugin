// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../App";

vi.mock("../hooks/useAvatarSocket", () => ({
  useAvatarSocket: () => ({ state: "IDLE", events: [], connected: true }),
}));

vi.mock("lottie-react", () => ({
  default: () => <div data-testid="lottie" />,
}));

describe("App", () => {
  it("renders scenario selector and state badge", () => {
    render(<App />);
    expect(screen.getByText(/Scenario/i)).toBeInTheDocument();
    expect(screen.getByText(/IDLE/i)).toBeInTheDocument();
  });
});
