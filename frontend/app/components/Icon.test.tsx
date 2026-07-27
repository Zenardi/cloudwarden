import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Icon, { ICONS, type IconName } from "./Icon";

const NAMES = Object.keys(ICONS) as IconName[];

describe("Icon", () => {
  // --- Positive: the registry drives what renders ---------------------------
  it("test_icon_renders_registered_path_by_name", () => {
    // "overview" is the 4-tile grid glyph — its registry entry is four <rect>s on
    // the 24-unit canvas. Rendering by name must emit exactly that vector body.
    const { container } = render(<Icon name="overview" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg!.querySelectorAll("rect")).toHaveLength(4);
  });

  it("test_all_registered_icon_names_render", () => {
    // Every registered name must produce a drawable <svg> (guards against a name
    // in the union with no body, or a typo'd registry key).
    expect(NAMES.length).toBeGreaterThan(0);
    for (const name of NAMES) {
      const { container } = render(<Icon name={name} />);
      const svg = container.querySelector("svg");
      expect(svg, `icon "${name}" should render an <svg>`).not.toBeNull();
      expect(svg!.children.length).toBeGreaterThan(0);
    }
  });

  // --- Accessibility --------------------------------------------------------
  it("test_default_is_aria_hidden", () => {
    // Decorative by default: hidden from assistive tech, and no img role.
    const { container } = render(<Icon name="costs" />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("role");
  });

  it("test_title_prop_sets_role_img_and_accessible_name", () => {
    // A meaningful, standalone icon opts in via `title`: role=img + a <title> that
    // supplies the accessible name, and it is no longer aria-hidden.
    render(<Icon name="runs" title="Runs" />);
    const img = screen.getByRole("img", { name: "Runs" });
    expect(img.tagName.toLowerCase()).toBe("svg");
    expect(img).not.toHaveAttribute("aria-hidden");
    expect(img.querySelector("title")).toHaveTextContent("Runs");
  });

  // --- Sizing / style contract ---------------------------------------------
  it("test_size_prop_sets_width_height", () => {
    const { container } = render(<Icon name="menu" size={15} />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("width", "15");
    expect(svg).toHaveAttribute("height", "15");
  });

  it("keeps the nav icon markup byte-stable (stroked 18px / 1.75 / currentColor)", () => {
    // The Nav migration must be a visual no-op. Lock the FULL attribute set so no
    // stray attribute (e.g. a leaked role) and no changed value can creep in.
    const { container } = render(<Icon name="overview" className="nav-ico" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttributeNames().sort()).toEqual(
      [
        "aria-hidden", "class", "fill", "height", "stroke",
        "stroke-linecap", "stroke-linejoin", "stroke-width", "viewBox", "width",
      ].sort(),
    );
    expect(svg.getAttribute("class")).toBe("nav-ico");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("width")).toBe("18");
    expect(svg.getAttribute("height")).toBe("18");
    expect(svg.getAttribute("fill")).toBe("none");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
    expect(svg.getAttribute("stroke-width")).toBe("1.75");
    expect(svg.getAttribute("stroke-linecap")).toBe("round");
    expect(svg.getAttribute("stroke-linejoin")).toBe("round");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("supports a custom strokeWidth for non-nav glyphs (e.g. the spinner)", () => {
    const { container } = render(<Icon name="refresh" strokeWidth={1.9} />);
    expect(container.querySelector("svg")).toHaveAttribute("stroke-width", "1.9");
  });

  it("renders filled glyphs (the kebab) with fill=currentColor and no stroke", () => {
    // The kebab is solid dots, not strokes — `filled` flips the paint model.
    const { container } = render(<Icon name="kebab" filled />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("fill", "currentColor");
    expect(svg).not.toHaveAttribute("stroke");
    expect(svg).not.toHaveAttribute("stroke-width");
    expect(svg.querySelectorAll("circle")).toHaveLength(3);
  });

  it("applies a custom className", () => {
    const { container } = render(<Icon name="menu" className="spin-ico" />);
    expect(container.querySelector("svg")).toHaveClass("spin-ico");
  });

  // --- Negative / edge ------------------------------------------------------
  it("test_unknown_name_returns_null_without_throwing", () => {
    // An unregistered name renders nothing rather than throwing — a missing icon
    // must never take down the surrounding UI.
    const { container } = render(<Icon name={"nonexistent" as IconName} />);
    expect(container.querySelector("svg")).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });
});
