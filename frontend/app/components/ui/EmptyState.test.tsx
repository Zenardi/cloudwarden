import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("test_empty_state_renders_title_desc_action", () => {
    render(
      <EmptyState
        title="No recommendations"
        description="The latest run found none."
        action={<button>Run now</button>}
      />,
    );
    expect(screen.getByText("No recommendations")).toBeInTheDocument();
    expect(screen.getByText("The latest run found none.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run now" })).toBeInTheDocument();
  });

  it("renders the .panel-empty container class", () => {
    const { container } = render(<EmptyState title="Empty" />);
    const root = container.firstChild as HTMLElement;
    expect(root).toHaveClass("panel-empty");
  });

  it("omits description and action nodes when not provided", () => {
    const { container } = render(<EmptyState title="Only title" />);
    // Just the title node inside the panel-empty container.
    const root = container.firstChild as HTMLElement;
    expect(root.childElementCount).toBe(1);
    expect(screen.getByText("Only title")).toBeInTheDocument();
  });

  it("merges a caller className after the base class", () => {
    const { container } = render(<EmptyState title="T" className="mine" />);
    const root = container.firstChild as HTMLElement;
    expect(root).toHaveClass("panel-empty");
    expect(root).toHaveClass("mine");
  });
});
