import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ThemeToggle from "./ThemeToggle";
import { THEME_KEY } from "../lib/theme";

/**
 * Controllable `(prefers-color-scheme: dark)` stub — jsdom has no `matchMedia`.
 * `emit()` flips the OS preference and notifies subscribers, exercising the
 * "system" mode's live re-resolution.
 */
function mockMedia(prefersDark: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql = {
    matches: prefersDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener: (_t: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
    removeEventListener: (_t: string, cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
  };
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue(mql));
  return {
    emit(matches: boolean) {
      mql.matches = matches;
      for (const cb of listeners) cb({ matches } as MediaQueryListEvent);
    },
  };
}

/** In-memory `Storage` — this jsdom build ships no working `localStorage`. */
function memoryStorage(throwOnGet = false) {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((k: string) => {
      if (throwOnGet) throw new Error("storage blocked");
      return store.get(k) ?? null;
    }),
    setItem: vi.fn((k: string, v: string) => void store.set(k, String(v))),
    removeItem: vi.fn((k: string) => void store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

const themeAttr = () => document.documentElement.getAttribute("data-theme");

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
  mockMedia(true); // default OS preference = dark
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeToggle", () => {
  it("renders a labelled toggle button defaulting to system", () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole("button", { name: /theme: system/i });
    expect(btn).toHaveClass("theme-toggle");
    // The visible label mirrors the preference.
    expect(btn).toHaveTextContent("System");
  });

  it("adopts the persisted preference on mount and stamps <html>", () => {
    localStorage.setItem(THEME_KEY, "dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("button")).toHaveTextContent("Dark");
    expect(themeAttr()).toBe("dark");
  });

  it("test_toggle_cycles_system_light_dark_and_persists", () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole("button");

    // Starts at system (nothing persisted yet).
    expect(btn).toHaveTextContent("System");

    fireEvent.click(btn); // → light
    expect(btn).toHaveTextContent("Light");
    expect(themeAttr()).toBe("light");
    expect(localStorage.getItem(THEME_KEY)).toBe("light");

    fireEvent.click(btn); // → dark
    expect(btn).toHaveTextContent("Dark");
    expect(themeAttr()).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    fireEvent.click(btn); // → back to system
    expect(btn).toHaveTextContent("System");
    expect(themeAttr()).toBe("system");
    expect(localStorage.getItem(THEME_KEY)).toBe("system");
  });

  it("reflects the resolved theme while following the system, and updates on OS change", () => {
    const media = mockMedia(false); // OS = light, in system mode
    render(<ThemeToggle />);
    // While in system mode the label stays "System" but the accessible hint
    // discloses what it currently resolves to.
    expect(screen.getByRole("button", { name: /system \(light\)/i })).toBeInTheDocument();

    act(() => media.emit(true)); // OS flips to dark (state update outside a DOM event)
    expect(screen.getByRole("button", { name: /system \(dark\)/i })).toBeInTheDocument();
  });

  it("degrades to system when reading the stored preference throws", () => {
    vi.stubGlobal("localStorage", memoryStorage(true));
    render(<ThemeToggle />);
    expect(screen.getByRole("button")).toHaveTextContent("System");
  });
});
