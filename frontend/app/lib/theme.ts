/**
 * CloudWarden theme resolver (M15.6). The single source of truth for the
 * light/dark/system preference: how it is read, persisted, resolved against the
 * OS, and stamped onto `<html data-theme>` for the CSS layer to paint.
 *
 * The preference itself lives on `<html data-theme>` (not the resolved value):
 * `light`/`dark` paint directly, and `system` is resolved by CSS via
 * `@media (prefers-color-scheme: …)` in `app/styles/tokens.css`, so an OS change
 * repaints with zero JavaScript and zero flash. This module mirrors the
 * localStorage-preference pattern already proven for the sidebar collapse in
 * `AppShell.tsx` (try/catch, hydrate-after-mount). See docs/frontend-design-system.md.
 */

/** User preference. `system` follows the OS `prefers-color-scheme`. */
export type Theme = "system" | "light" | "dark";
/** A concrete, paintable theme (what `system` resolves to right now). */
export type ResolvedTheme = "light" | "dark";

/** localStorage key holding the persisted {@link Theme}. */
export const THEME_KEY = "cw.theme";

/** The order the toggle steps through: system → light → dark → system. */
const CYCLE: readonly Theme[] = ["system", "light", "dark"];

const isTheme = (v: unknown): v is Theme =>
  v === "system" || v === "light" || v === "dark";

/** The OS dark-scheme query, or `null` when `matchMedia` is unavailable (SSR / old browsers). */
function darkQuery(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  return window.matchMedia("(prefers-color-scheme: dark)");
}

/**
 * Whether the OS currently prefers a dark UI. Defaults to `true` when the query
 * is unavailable — CloudWarden has always been dark, so that is the safe fallback.
 */
export function systemPrefersDark(): boolean {
  const q = darkQuery();
  return q ? q.matches : true;
}

/** Read the persisted preference; `system` when unset, unrecognised, or unreadable. */
export function readTheme(): Theme {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return isTheme(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

/** Persist the preference; storage errors (private mode, quota) are swallowed. */
export function persistTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* non-fatal — the preference just won't survive a reload */
  }
}

/** Resolve a preference to a concrete `light`/`dark` (`system` → the OS choice). */
export function resolveTheme(pref: Theme): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  return systemPrefersDark() ? "dark" : "light";
}

/**
 * Stamp the preference on `<html data-theme>` so the CSS layer paints it, and
 * return the concrete theme it currently renders as. Safe to call on the server
 * (no-op when there is no document).
 */
export function applyTheme(pref: Theme): ResolvedTheme {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", pref);
  }
  return resolveTheme(pref);
}

/** Advance to the next preference in the cycle; an unknown value restarts at `system`. */
export function nextTheme(current: Theme): Theme {
  return CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
}

/**
 * Subscribe to OS `prefers-color-scheme` changes; `cb` receives the new resolved
 * theme. Returns an unsubscribe function (a no-op when `matchMedia` is absent).
 */
export function subscribeSystem(cb: (resolved: ResolvedTheme) => void): () => void {
  const q = darkQuery();
  if (!q) return () => {};
  const handler = (e: MediaQueryListEvent) => cb(e.matches ? "dark" : "light");
  q.addEventListener("change", handler);
  return () => q.removeEventListener("change", handler);
}

/**
 * Pre-paint script (stringified) injected inline in `<head>` by `layout.tsx`. It
 * stamps `data-theme` from the persisted preference *before first paint*, so the
 * first frame already matches the chosen theme — no flash of the wrong theme.
 * `system` is left as-is for the CSS media query to resolve. Kept dependency-free
 * and defensive: any failure falls back to `system`. `THEME_KEY` is inlined so
 * the script and the module never drift.
 */
export const NO_FLASH_SCRIPT =
  `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});` +
  `document.documentElement.setAttribute("data-theme",` +
  `t==="light"||t==="dark"?t:"system");}` +
  `catch(e){document.documentElement.setAttribute("data-theme","system");}})();`;
