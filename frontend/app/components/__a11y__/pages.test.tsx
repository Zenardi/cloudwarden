import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import Costs from "../../costs/page";
import LoginPage from "../../login/page";
import Overview from "../../page";

// Render Next's <Link> as a plain anchor — the app-router runtime/router context
// isn't present under jsdom, and axe only cares about the emitted <a>.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: unknown; children: unknown }) => (
    <a href={typeof href === "string" ? href : "#"} {...rest}>
      {children as never}
    </a>
  ),
}));

// The data pages fetch on mount; stub the API so they settle into their real
// empty-state DOM (skeletons → "no data" panels) deterministically, offline.
vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  const apiGet = vi.fn((path: string) => {
    if (path.startsWith("/api/costs/summary")) return Promise.resolve({});
    if (path.startsWith("/api/costs/monthly"))
      return Promise.resolve({ months: 6, currency: "USD", series: [] });
    if (path.startsWith("/api/costs/")) return Promise.resolve([]);
    if (path.startsWith("/api/governance/posture"))
      return Promise.resolve({ totals: { evaluated: 0, compliant: 0, violations: 0 }, by_policy: [] });
    if (path.startsWith("/api/carbon")) return Promise.resolve({ total_gco2e: 0 });
    if (path.startsWith("/api/summary")) return Promise.resolve(null);
    if (path.startsWith("/api/runs/latest")) return Promise.resolve(null);
    return Promise.resolve([]);
  });
  return {
    ...actual,
    apiGet,
    getCostTrend: vi.fn().mockRejectedValue(new Error("no trend")),
    listAnomalies: vi.fn().mockResolvedValue([]),
    listForecasts: vi.fn().mockResolvedValue([]),
  };
});

// Run only WCAG 2.x A/AA rules — best-practice checks (single-main, region,
// heading-order) presume a full document and are false positives at page scope.
const AXE_OPTS = {
  runOnly: {
    type: "tag" as const,
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
};

describe("axe gate proves it catches real violations", () => {
  it("test_seeded_violation_is_detected", async () => {
    // An <img> with no alt text is a textbook WCAG failure (1.1.1). If axe let
    // this pass, every "no violations" assertion below would be worthless.
    const { container } = render(
      <main>
        <img src="/logo.png" />
      </main>,
    );
    const results = await axe(container, AXE_OPTS);
    expect(results.violations.length).toBeGreaterThan(0);
    expect(results.violations.map((v) => v.id)).toContain("image-alt");
  });
});

describe("key pages have no axe violations", () => {
  it("test_login_page_has_no_axe_violations", async () => {
    const { container } = render(
      <main>
        <LoginPage />
      </main>,
    );
    expect(await axe(container, AXE_OPTS)).toHaveNoViolations();
  });

  it("test_overview_page_has_no_axe_violations", async () => {
    const { container } = render(
      <main>
        <Overview />
      </main>,
    );
    // Wait for the fetch-driven panels to reach their settled empty state.
    await screen.findByText(/No summary yet/i);
    await screen.findByText("No cost data yet.");
    expect(await axe(container, AXE_OPTS)).toHaveNoViolations();
  });

  it("test_costs_page_has_no_axe_violations", async () => {
    const { container } = render(
      <main>
        <Costs />
      </main>,
    );
    await screen.findByText("No cost data to chart.");
    expect(await axe(container, AXE_OPTS)).toHaveNoViolations();
  });
});
