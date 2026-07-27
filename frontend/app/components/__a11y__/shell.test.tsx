import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import AppShell from "../AppShell";
import { RowActionsMenu } from "../RowActionsMenu";

// AppShell + AuthGate read the router; pin a stable route so the chrome renders.
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: unknown; children: unknown }) => (
    <a href={typeof href === "string" ? href : "#"} {...rest}>
      {children as never}
    </a>
  ),
}));

const AXE_OPTS = {
  runOnly: {
    type: "tag" as const,
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
};

const focusablesIn = (root: Element) =>
  Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  );

describe("app shell / mobile drawer", () => {
  it("test_open_drawer_traps_focus_and_esc_closes", () => {
    const { container } = render(
      <AppShell>
        <p>Page body</p>
      </AppShell>,
    );
    const shell = container.querySelector(".app-shell") as HTMLElement;
    const hamburger = screen.getByRole("button", { name: "Open navigation" });
    expect(shell).toHaveAttribute("data-mobile-open", "false");

    // Open the drawer → focus must move inside it (not left on the hamburger).
    fireEvent.click(hamburger);
    expect(shell).toHaveAttribute("data-mobile-open", "true");
    const drawer = container.querySelector(".sidebar") as HTMLElement;
    expect(drawer.contains(document.activeElement)).toBe(true);

    // Tab from the last item wraps to the first, and Shift+Tab wraps back — the
    // focus stays trapped inside the open drawer.
    const items = focusablesIn(drawer);
    const first = items[0];
    const last = items[items.length - 1];
    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    // Escape closes the drawer AND restores focus to the trigger.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(shell).toHaveAttribute("data-mobile-open", "false");
    expect(document.activeElement).toBe(hamburger);
  });

  it("test_shell_has_no_axe_violations", async () => {
    const { container } = render(
      <AppShell>
        <h1>Overview</h1>
        <p>Page body</p>
      </AppShell>,
    );
    // Open the drawer so the menu/close affordances are audited too.
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(await axe(container, AXE_OPTS)).toHaveNoViolations();
  });
});

describe("row actions overflow menu", () => {
  it("test_row_actions_menu_has_no_axe_violations_and_exposes_menu_semantics", async () => {
    const { container } = render(
      <RowActionsMenu
        label="Row actions"
        open
        onToggle={() => {}}
        onClose={() => {}}
        items={[
          { label: "Edit", onClick: () => {} },
          { label: "Delete", onClick: () => {}, danger: true },
        ]}
      />,
    );
    // ARIA menu semantics: a named menu with menuitem children.
    const menu = screen.getByRole("menu", { name: "Row actions" });
    expect(menu).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    expect(await axe(container, AXE_OPTS)).toHaveNoViolations();
  });

  it("test_row_actions_menu_arrow_keys_rove_focus", () => {
    render(
      <RowActionsMenu
        label="Row actions"
        open
        onToggle={() => {}}
        onClose={() => {}}
        items={[
          { label: "Edit", onClick: () => {} },
          { label: "Delete", onClick: () => {}, danger: true },
        ]}
      />,
    );
    const items = screen.getAllByRole("menuitem");
    // The menu grabs focus on open; arrows rove (and wrap) between items.
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "End" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
  });
});
