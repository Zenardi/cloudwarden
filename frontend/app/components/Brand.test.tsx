import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Brand, { BRAND_NAME, Logo, Wordmark } from "./Brand";

describe("Brand", () => {
  // --- Positive: the mark / wordmark / lockup all render themeable SVG ------
  it("test_logo_renders_svg_with_currentColor", () => {
    // The mark inherits `currentColor` so it themes for free (no hard-coded fill).
    const { container } = render(<Logo />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("fill", "currentColor");
  });

  it("test_wordmark_renders_svg_with_currentColor", () => {
    // The wordmark is real vector paths (no <text>, no font dependency) and also
    // inherits currentColor.
    const { container } = render(<Wordmark />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("fill", "currentColor");
    expect(container.querySelector("path")).not.toBeNull();
  });

  it("test_brand_lockup_has_accessible_name_cloudwarden", () => {
    // The default lockup exposes exactly ONE accessible name — the inner mark and
    // wordmark are decorative within it, so assistive tech isn't told "CloudWarden"
    // three times.
    render(<Brand />);
    expect(screen.getByRole("img", { name: BRAND_NAME })).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("test_variant_mark_renders_mark_only", () => {
    // mark → a single, square SVG (the wide wordmark would not be square).
    const { container } = render(<Brand variant="mark" size={32} />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(1);
    expect(svgs[0].getAttribute("width")).toBe(svgs[0].getAttribute("height"));
  });

  it("test_variant_wordmark_has_accessible_name", () => {
    render(<Brand variant="wordmark" />);
    expect(screen.getByRole("img", { name: BRAND_NAME })).toBeInTheDocument();
  });

  it("test_size_prop_sets_svg_dimensions", () => {
    const { container } = render(<Brand variant="mark" size={40} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "40");
    expect(svg).toHaveAttribute("height", "40");
  });

  it("test_lockup_renders_both_mark_and_wordmark", () => {
    const { container } = render(<Brand variant="lockup" />);
    expect(container.querySelectorAll("svg")).toHaveLength(2);
  });

  // --- Negative / edge cases ------------------------------------------------
  it("test_unknown_variant_falls_back_to_lockup", () => {
    const { container } = render(<Brand variant={"bogus" as never} />);
    expect(screen.getByRole("img", { name: BRAND_NAME })).toBeInTheDocument();
    // fell back to the lockup → both the mark and the wordmark are present
    expect(container.querySelectorAll("svg")).toHaveLength(2);
  });

  it("test_decorative_usage_is_aria_hidden", () => {
    // Decorative use (e.g. next to a visible text label) is taken off the a11y tree.
    const { container } = render(<Brand decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("test_decorative_standalone_mark_is_aria_hidden", () => {
    const { container } = render(<Logo decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("test_custom_title_overrides_accessible_name", () => {
    render(<Logo title="CloudWarden home" />);
    expect(screen.getByRole("img", { name: "CloudWarden home" })).toBeInTheDocument();
  });

  it("test_className_is_applied", () => {
    const { container } = render(<Brand variant="mark" className="brand-mark" />);
    expect(container.querySelector("svg")).toHaveClass("brand-mark");
  });
});
