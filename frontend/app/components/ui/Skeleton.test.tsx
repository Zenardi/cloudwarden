import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Skeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("test_skeleton_is_aria_hidden", () => {
    // Purely decorative loading placeholder — kept out of the a11y tree.
    const { container } = render(<Skeleton />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveAttribute("aria-hidden", "true");
  });

  it("emits the canonical `skeleton skeleton-<variant>` classes", () => {
    const { container, rerender } = render(<Skeleton variant="line" />);
    let el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton");
    expect(el).toHaveClass("skeleton-line");

    rerender(<Skeleton variant="value" />);
    el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton");
    expect(el).toHaveClass("skeleton-value");

    rerender(<Skeleton variant="row" />);
    el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton");
    expect(el).toHaveClass("skeleton-row");
  });

  it("defaults to the line variant", () => {
    const { container } = render(<Skeleton />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton-line");
  });

  it("adds the `short` modifier on a line", () => {
    const { container } = render(<Skeleton variant="line" short />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton");
    expect(el).toHaveClass("skeleton-line");
    expect(el).toHaveClass("short");
  });

  it("merges a caller className", () => {
    const { container } = render(<Skeleton variant="row" className="mcc-chart-reserve" />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveClass("skeleton");
    expect(el).toHaveClass("skeleton-row");
    expect(el).toHaveClass("mcc-chart-reserve");
  });
});
