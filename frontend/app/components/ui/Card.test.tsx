import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card, KpiCard } from "./Card";

describe("Card", () => {
  it("renders the .card class around its children", () => {
    render(<Card>Body</Card>);
    const el = screen.getByText("Body");
    expect(el).toHaveClass("card");
  });

  it("merges a caller className after the base class", () => {
    render(<Card className="kpi">Body</Card>);
    const el = screen.getByText("Body");
    expect(el).toHaveClass("card");
    expect(el).toHaveClass("kpi");
  });

  it("forwards arbitrary props (role)", () => {
    render(<Card role="group">Body</Card>);
    expect(screen.getByRole("group")).toHaveClass("card");
  });
});

describe("KpiCard", () => {
  it("test_kpi_card_renders_label_and_value", () => {
    const { container } = render(<KpiCard label="Spend" value="€120/mo" />);
    expect(container.querySelector(".card")).not.toBeNull();
    expect(screen.getByText("Spend")).toHaveClass("label");
    const value = screen.getByText("€120/mo");
    expect(value).toHaveClass("value");
    expect(value).not.toHaveClass("unavailable");
  });

  it("test_kpi_card_unavailable_shows_dash_muted", () => {
    // A metric that couldn't load reads as "no data" (—), never a fabricated value.
    render(<KpiCard label="Spend" value="€120/mo" unavailable />);
    expect(screen.queryByText("€120/mo")).toBeNull();
    const value = screen.getByText("—");
    expect(value).toHaveClass("value");
    expect(value).toHaveClass("unavailable");
  });

  it("renders an optional note with the .card-note class", () => {
    const { container } = render(<KpiCard label="Spend" value="€1" note="last 30 days" />);
    const note = screen.getByText("last 30 days");
    expect(note).toHaveClass("card-note");
    // No note element when none is supplied.
    render(<KpiCard label="X" value="1" />);
    expect(container.querySelectorAll(".card-note")).toHaveLength(1);
  });

  it("merges a caller className onto the card", () => {
    const { container } = render(<KpiCard label="L" value="1" className="kpi" />);
    const card = container.querySelector(".card");
    expect(card).toHaveClass("kpi");
  });
});
