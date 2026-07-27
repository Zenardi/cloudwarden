import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { COPY } from "../lib/copy";
import { BarList } from "./BarList";

describe("BarList", () => {
  it("test_empty_state_uses_copy_module", () => {
    render(<BarList items={[]} />);
    // The empty state text is sourced from the centralized copy module, not an
    // ad-hoc inline literal.
    expect(screen.getByText(COPY.empty.generic)).toBeInTheDocument();
  });

  it("renders a ranked row with its formatted amount and share", () => {
    render(
      <BarList
        items={[
          { key: "a", label: "Alpha", value: 75, currency: "USD" },
          { key: "b", label: "Beta", value: 25, currency: "USD" },
        ]}
      />,
    );
    // Share of total is rendered via the shared formatter (75/100 → 75%).
    const alpha = screen.getByRole("img", { name: /Alpha:.*75%/ });
    expect(alpha).toBeInTheDocument();
  });
});
