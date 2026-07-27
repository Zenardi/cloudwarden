/**
 * CloudWarden design tokens (M15.1) — the TypeScript mirror of
 * `app/styles/tokens.css`. Components and tests import these constants so the
 * app shares one vocabulary for type, spacing, radius, elevation, motion and
 * z-index. Values are a 1:1 lift of the CSS layer (kept in sync by
 * `tokens.test.ts`); changing a value here without changing the CSS — or vice
 * versa — is a bug the test suite is designed to surface.
 *
 * See docs/frontend-design-system.md for the usage guide.
 */

/** Type scale in px. `base` (14) is the body size; the ramp is strictly ascending. */
export const typeScale = {
  "3xs": 10,
  "2xs": 11,
  xs: 12,
  sm: 13,
  base: 14,
  md: 15,
  lg: 17,
  xl: 20,
  "2xl": 24,
  "3xl": 26,
  "4xl": 28,
} as const;

/** Line-height multipliers (unitless). */
export const lineHeight = {
  tight: 1.4,
  base: 1.5,
  relaxed: 1.7,
} as const;

/** Spacing scale in px on a 4pt base. */
export const spacingScale = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
} as const;

/** Corner radii in px. `pill` (999) is the fully-rounded end-cap. */
export const radius = {
  xs: 3,
  sm: 4,
  bar: 5,
  md: 6,
  menuItem: 7,
  lg: 8,
  xl: 10,
  pill: 999,
} as const;

/** Elevation shadows as ready-to-use CSS `box-shadow` values. */
export const shadows = {
  drawer: "2px 0 24px rgba(0, 0, 0, .4)",
  menu: "0 10px 30px rgba(0, 0, 0, .45)",
  cardHover: "0 8px 22px -10px rgba(0, 0, 0, .55)",
} as const;

/** Motion vocabulary: durations, per-item delays, and easing curves. */
export const motion = {
  durations: {
    fast: ".12s",
    control: ".15s",
    hover: ".16s",
    shell: ".18s",
    drawer: ".22s",
    rise: ".4s",
    grow: ".45s",
    spin: ".8s",
    shimmer: "1.3s",
  },
  delays: {
    stagger: ".06s",
  },
  easings: {
    out: "cubic-bezier(.22, 1, .36, 1)",
    standard: "ease",
    inOut: "ease-in-out",
    linear: "linear",
  },
} as const;

/** Semantic z-index layers, low → high (no arbitrary 999s). */
export const zIndex = {
  mobilebar: 90,
  sidebar: 100,
  scrim: 190,
  drawer: 200,
  menu: 210,
} as const;

/**
 * Semantic color token names, as they appear in `tokens.css`. Kept as CSS custom
 * property names (not hex values) because color resolution is theme-dependent —
 * the light theme (M15.6) will override these same names.
 */
export const colorTokens = [
  "--bg",
  "--panel",
  "--panel2",
  "--border",
  "--text",
  "--text-strong",
  "--muted",
  "--accent",
  "--accent-strong",
  "--on-accent",
  "--green",
  "--amber",
  "--red",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--chart-6",
  "--chart-other",
  "--scrim",
] as const;
