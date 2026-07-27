/**
 * Brand constants for contexts that need *concrete* values rather than CSS
 * custom properties — the PWA manifest, the OpenGraph image, and `<head>`
 * metadata all run where `var(--accent)` cannot resolve. These hexes MIRROR the
 * M15.1 design tokens in `app/styles/tokens.css` (dark theme); keep them in sync.
 *
 * The product name and copy live here too so the manifest, metadata and social
 * card all speak with one voice.
 */

/** Product name — one word, camel-cased. The accessible/app/social name. */
export const BRAND_NAME = "CloudWarden";

/** Short label for cramped install surfaces (home-screen, app switcher). */
export const BRAND_SHORT_NAME = "CloudWarden";

/** One-line positioning used on the social card. */
export const BRAND_TAGLINE = "Multi-cloud governance-as-code & FinOps";

/** Full description — shared by <meta description>, OpenGraph, Twitter, manifest. */
export const BRAND_DESCRIPTION =
  "Multi-cloud governance-as-code & FinOps: policy posture, cost analysis, right-sizing recommendations, and guarded remediation.";

/* --- Colours (mirror tokens.css, dark theme) -------------------------------- */
/** Page background — `--bg`. App splash + browser theme-color. */
export const BRAND_BG = "#0f1420";
/** Raised surface — `--panel`. */
export const BRAND_PANEL = "#171e2e";
/** The single splash of brand colour — `--accent`. The mark's fill. */
export const BRAND_ACCENT = "#4f8cff";
/** Body text — `--text`. */
export const BRAND_TEXT = "#e6ecff";
/** Strongest text (the wordmark) — `--text-strong`. */
export const BRAND_TEXT_STRONG = "#ffffff";
/** Secondary text (the tagline) — `--muted`. */
export const BRAND_MUTED = "#9aa7c7";
