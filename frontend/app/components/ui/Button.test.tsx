import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./Button";

describe("Button", () => {
  it("test_button_variant_applies_expected_class", () => {
    // Each named variant emits exactly the matching globals.css modifier class
    // on the native <button> (primary/approve/reject), no restyle.
    const { rerender } = render(<Button variant="primary">Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveClass("primary");

    rerender(<Button variant="approve">Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveClass("approve");

    rerender(<Button variant="reject">Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveClass("reject");
  });

  it("test_button_disabled_blocks_onClick", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("test_button_loading_shows_spinner_and_disables", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Save" });
    // Loading implies disabled + a busy hint for assistive tech...
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    // ...and a rendered spinner glyph (the shared refresh Icon).
    expect(btn.querySelector("svg.spin-ico")).not.toBeNull();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("test_unknown_variant_falls_back_to_default", () => {
    // An unknown variant (and the explicit "ghost") carry NO modifier class —
    // the bare <button> base styling, never a stray primary/approve/reject.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    render(<Button variant={"bogus" as any}>X</Button>);
    const btn = screen.getByRole("button", { name: "X" });
    expect(btn).not.toHaveClass("primary");
    expect(btn).not.toHaveClass("approve");
    expect(btn).not.toHaveClass("reject");
    expect(btn.getAttribute("class")).toBeNull();
  });

  it("ghost variant renders the bare button with no modifier class", () => {
    render(<Button variant="ghost">Ghost</Button>);
    expect(screen.getByRole("button", { name: "Ghost" }).getAttribute("class")).toBeNull();
  });

  it("forwards onClick when enabled", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Click" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("merges a caller className after the variant class", () => {
    render(
      <Button variant="approve" className="grow">
        M
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "M" });
    expect(btn).toHaveClass("approve");
    expect(btn).toHaveClass("grow");
  });

  it("forwards arbitrary button props (type, title)", () => {
    render(
      <Button type="submit" title="tip">
        S
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "S" });
    expect(btn).toHaveAttribute("type", "submit");
    expect(btn).toHaveAttribute("title", "tip");
  });
});
