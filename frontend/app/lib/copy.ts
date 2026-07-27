/**
 * Centralized product microcopy (M15.8) — the single source of truth for
 * user-facing strings so voice and terminology stay consistent across the app.
 * See docs/brand-voice.md for the principles and glossary these strings follow
 * (e.g. "sign in" — never "log in"; errors are human and actionable).
 *
 * Components import the typed tree directly (`COPY.login.heading`) for
 * autocomplete and compile-time safety. `copy("a.b.c")` is the defensive escape
 * hatch for dynamic keys — it always returns a non-empty string, never
 * `undefined`, so a bad key can never leak into the UI.
 */

export const COPY = {
  login: {
    heading: "Welcome back",
    subheading:
      "Sign in with your organization's identity provider to continue.",
    cta: "Sign in with SSO",
    ctaBusy: "Redirecting…",
    // Human + actionable — the raw exception never reaches the user.
    errorTitle: "We couldn't start sign-in",
    errorBody: "Check your connection and try again.",
    retry: "Try again",
  },
  empty: {
    // A neutral, reusable empty state for lists/panels with no rows yet.
    generic: "No data yet.",
    // The Overview cost-drivers panel before any cost data has been collected.
    cost: "No cost data yet.",
    // A chart that has nothing to plot (all-zero or empty series).
    chart: "No cost data to chart.",
    // Monthly spend before a full month of history exists.
    monthly:
      "No monthly data yet — cost history spans less than a month. More months appear here as data accumulates.",
    // The Overview AI narrative before the first run has produced one.
    summary: "No summary yet.",
  },
  error: {
    // Prefix for an inline load failure that keeps the underlying detail.
    load: "Couldn't load",
  },
} as const;

/** Safe fallback returned for an unknown/blank copy key — never `undefined`. */
export const COPY_FALLBACK = "—";

/**
 * Resolve a dotted copy key (e.g. `"login.cta"`) to its string. Returns
 * `fallback` (default {@link COPY_FALLBACK}) when the key is missing, blank, or
 * resolves to a branch rather than a leaf string — so callers can never render
 * `undefined`.
 */
export function copy(key: string, fallback: string = COPY_FALLBACK): string {
  const value = key.split(".").reduce<unknown>((node, part) => {
    if (node !== null && typeof node === "object") {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, COPY);
  return typeof value === "string" && value.length > 0 ? value : fallback;
}
