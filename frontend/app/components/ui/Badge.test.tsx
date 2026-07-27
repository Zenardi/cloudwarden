import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./Badge";

describe("Badge", () => {
  it("test_badge_severity_maps_to_class_with_text", () => {
    // severity token -> `badge <token>` (low/medium/high), children supply the text.
    const { rerender } = render(<Badge variant="high">High</Badge>);
    let el = screen.getByText("High");
    expect(el).toHaveClass("badge");
    expect(el).toHaveClass("high");

    rerender(<Badge variant="medium">Medium</Badge>);
    el = screen.getByText("Medium");
    expect(el).toHaveClass("badge");
    expect(el).toHaveClass("medium");

    rerender(<Badge variant="low">Low</Badge>);
    el = screen.getByText("Low");
    expect(el).toHaveClass("badge");
    expect(el).toHaveClass("low");
  });

  it("maps status tokens to their classes", () => {
    for (const status of ["approved", "rejected", "valid", "invalid"] as const) {
      const { unmount } = render(<Badge variant={status}>{status}</Badge>);
      const el = screen.getByText(status);
      expect(el).toHaveClass("badge");
      expect(el).toHaveClass(status);
      unmount();
    }
  });

  it("renders the bare .badge when no variant is given", () => {
    render(<Badge>Neutral</Badge>);
    const el = screen.getByText("Neutral");
    expect(el).toHaveClass("badge");
    expect(el.getAttribute("class")).toBe("badge");
  });

  it("passes an unknown variant straight through (base badge styling)", () => {
    render(<Badge variant="env-prod">Prod</Badge>);
    const el = screen.getByText("Prod");
    expect(el).toHaveClass("badge");
    expect(el).toHaveClass("env-prod");
  });

  it("merges a caller className after the variant class", () => {
    render(
      <Badge variant="low" className="mine">
        L
      </Badge>,
    );
    const el = screen.getByText("L");
    expect(el).toHaveClass("badge");
    expect(el).toHaveClass("low");
    expect(el).toHaveClass("mine");
  });

  it("forwards arbitrary props (title)", () => {
    render(
      <Badge variant="high" title="Risk: high">
        High
      </Badge>,
    );
    expect(screen.getByText("High")).toHaveAttribute("title", "Risk: high");
  });
});
