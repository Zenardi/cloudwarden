import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  NO_FLASH_SCRIPT,
  THEME_KEY,
  applyTheme,
  nextTheme,
  persistTheme,
  readTheme,
  resolveTheme,
  subscribeSystem,
  systemPrefersDark,
} from "./theme";

/**
 * Stub `window.matchMedia` with a controllable `(prefers-color-scheme: dark)`
 * query. `emit()` flips the OS preference and fires a `change` to every
 * registered listener — the mechanism the theme layer subscribes to. jsdom ships
 * no `matchMedia`, so every system-preference test drives it through here.
 */
function mockMedia(prefersDark: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql = {
    matches: prefersDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener: vi.fn((_type: string, cb: (e: MediaQueryListEvent) => void) =>
      listeners.add(cb),
    ),
    removeEventListener: vi.fn((_type: string, cb: (e: MediaQueryListEvent) => void) =>
      listeners.delete(cb),
    ),
  };
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue(mql));
  return {
    mql,
    emit(matches: boolean) {
      mql.matches = matches;
      for (const cb of listeners) cb({ matches } as MediaQueryListEvent);
    },
  };
}

/**
 * In-memory `Storage` — this jsdom build ships no working `localStorage`, so
 * every test that persists a preference installs one. `throwOn` forces the given
 * method to throw, exercising the private-mode / blocked-storage fallback.
 */
function memoryStorage(throwOn?: "getItem" | "setItem") {
  const store = new Map<string, string>();
  const boom = () => {
    throw new Error("storage blocked");
  };
  return {
    getItem: vi.fn((k: string) => (throwOn === "getItem" ? boom() : (store.get(k) ?? null))),
    setItem: vi.fn((k: string, v: string) => {
      if (throwOn === "setItem") boom();
      store.set(k, String(v));
    }),
    removeItem: vi.fn((k: string) => void store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-theme");
});

describe("readTheme", () => {
  it("test_resolve_defaults_to_system_when_unset", () => {
    // Nothing persisted → the neutral, OS-following default.
    expect(readTheme()).toBe("system");
  });

  it("test_persisted_preference_overrides_system", () => {
    localStorage.setItem(THEME_KEY, "light");
    expect(readTheme()).toBe("light");
    localStorage.setItem(THEME_KEY, "dark");
    expect(readTheme()).toBe("dark");
  });

  it("ignores an unrecognised stored value and falls back to system", () => {
    // A stale/corrupt key must never yield an out-of-union theme.
    localStorage.setItem(THEME_KEY, "solarized");
    expect(readTheme()).toBe("system");
  });

  it("test_localStorage_failure_falls_back_to_system", () => {
    // Private mode / blocked storage throws on read — degrade, don't crash.
    vi.stubGlobal("localStorage", memoryStorage("getItem"));
    expect(readTheme()).toBe("system");
  });
});

describe("persistTheme", () => {
  it("writes the preference to localStorage", () => {
    persistTheme("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
  });

  it("swallows storage errors (write never throws)", () => {
    vi.stubGlobal("localStorage", memoryStorage("setItem"));
    expect(() => persistTheme("light")).not.toThrow();
  });
});

describe("systemPrefersDark", () => {
  it("is true when the OS reports a dark preference", () => {
    mockMedia(true);
    expect(systemPrefersDark()).toBe(true);
  });

  it("is false when the OS reports a light preference", () => {
    mockMedia(false);
    expect(systemPrefersDark()).toBe(false);
  });

  it("defaults to dark when matchMedia is unavailable", () => {
    // No matchMedia (old browser / SSR-ish) — keep CloudWarden's historical dark.
    expect(typeof window.matchMedia).toBe("undefined");
    expect(systemPrefersDark()).toBe(true);
  });
});

describe("resolveTheme", () => {
  it("returns an explicit light/dark preference unchanged", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
  });

  it("resolves system against the OS preference (dark)", () => {
    mockMedia(true);
    expect(resolveTheme("system")).toBe("dark");
  });

  it("resolves system against the OS preference (light)", () => {
    mockMedia(false);
    expect(resolveTheme("system")).toBe("light");
  });
});

describe("applyTheme", () => {
  it("test_apply_theme_sets_data_theme_on_root", () => {
    applyTheme("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    applyTheme("system");
    expect(document.documentElement.getAttribute("data-theme")).toBe("system");
  });

  it("returns the resolved light|dark it currently paints as", () => {
    mockMedia(false); // OS = light
    expect(applyTheme("system")).toBe("light");
    expect(applyTheme("dark")).toBe("dark");
  });
});

describe("nextTheme", () => {
  it("cycles system → light → dark → system", () => {
    expect(nextTheme("system")).toBe("light");
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("system");
  });

  it("treats an unknown current value as the start of the cycle", () => {
    expect(nextTheme("bogus" as never)).toBe("system");
  });
});

describe("subscribeSystem", () => {
  it("test_system_change_updates_when_in_system_mode", () => {
    const media = mockMedia(true); // OS starts dark
    const cb = vi.fn();
    const unsubscribe = subscribeSystem(cb);

    media.emit(false); // OS flips to light
    expect(cb).toHaveBeenCalledWith("light");
    media.emit(true); // …and back to dark
    expect(cb).toHaveBeenCalledWith("dark");

    unsubscribe();
    expect(media.mql.removeEventListener).toHaveBeenCalled();
    cb.mockClear();
    media.emit(false); // no longer subscribed
    expect(cb).not.toHaveBeenCalled();
  });

  it("is a no-op unsubscribe when matchMedia is unavailable", () => {
    const cb = vi.fn();
    const unsubscribe = subscribeSystem(cb);
    expect(() => unsubscribe()).not.toThrow();
    expect(cb).not.toHaveBeenCalled();
  });
});

describe("NO_FLASH_SCRIPT", () => {
  it("stamps the persisted preference on <html> before paint", () => {
    localStorage.setItem(THEME_KEY, "light");
    new Function(NO_FLASH_SCRIPT)();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("falls back to system when storage throws", () => {
    vi.stubGlobal("localStorage", memoryStorage("getItem"));
    new Function(NO_FLASH_SCRIPT)();
    expect(document.documentElement.getAttribute("data-theme")).toBe("system");
  });

  it("normalises an unknown stored value to system", () => {
    localStorage.setItem(THEME_KEY, "neon");
    new Function(NO_FLASH_SCRIPT)();
    expect(document.documentElement.getAttribute("data-theme")).toBe("system");
  });
});
