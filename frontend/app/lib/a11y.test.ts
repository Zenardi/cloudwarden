import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { AA_LARGE, AA_NORMAL, contrastRatio, meetsAA, relativeLuminance } from "./a11y";

// ---------------------------------------------------------------------------
// Contrast math (WCAG 2.2 §1.4.3 / §1.4.11). These are the ground-truth checks
// the token-pair audit below relies on, so pin them to known reference values.
// ---------------------------------------------------------------------------
describe("contrast utility", () => {
  it("test_contrast_ratio_computed_correctly", () => {
    // Black on white is the canonical maximum (21:1); identical colors are 1:1.
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 2);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // #767676 on white is the textbook AA boundary (~4.54:1).
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    // Order-independent: contrast is symmetric in its two arguments.
    expect(contrastRatio("#4f8cff", "#0f1420")).toBeCloseTo(
      contrastRatio("#0f1420", "#4f8cff"),
      6,
    );
    // Shorthand hex resolves the same as its expanded form.
    expect(contrastRatio("#fff", "#000")).toBeCloseTo(21, 2);
  });

  it("test_relative_luminance_endpoints", () => {
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 5);
  });

  it("test_meetsAA_normal_and_large_thresholds", () => {
    expect(AA_NORMAL).toBe(4.5);
    expect(AA_LARGE).toBe(3);
    // #767676/white (4.54) clears normal text; a low-contrast gray pair fails.
    expect(meetsAA("#767676", "#ffffff")).toBe(true);
    // #949494/white ≈ 3.03 — passes large-text / non-text UI (≥3) but NOT normal.
    expect(meetsAA("#949494", "#ffffff")).toBe(false);
    expect(meetsAA("#949494", "#ffffff", { large: true })).toBe(true);
  });

  it("test_low_contrast_pair_fails_meetsAA", () => {
    // #a0a0a0/white ≈ 2.6 — fails both the normal AND the relaxed threshold.
    expect(meetsAA("#a0a0a0", "#ffffff")).toBe(false);
    expect(meetsAA("#a0a0a0", "#ffffff", { large: true })).toBe(false);
  });

  it("test_invalid_hex_throws", () => {
    expect(() => contrastRatio("nope", "#ffffff")).toThrow(/Invalid hex/);
    expect(() => relativeLuminance("#12")).toThrow(/Invalid hex/);
  });
});

// ---------------------------------------------------------------------------
// Token-pair audit: parse the real hex values out of tokens.css (the runtime
// source of truth) and assert every foreground/surface pair the app actually
// paints clears WCAG 2.2 AA — in BOTH the dark and the light theme. A token
// edit that regresses contrast fails here, at the token layer.
// ---------------------------------------------------------------------------
// Vitest runs with the frontend package root as cwd; read the token source of
// truth from there (deterministic regardless of the test file's own URL).
const tokensCss = readFileSync(resolve(process.cwd(), "app/styles/tokens.css"), "utf8");

const hexVars: Record<string, string> = {};
for (const m of tokensCss.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g)) {
  hexVars[m[1]] = m[2];
}

type Palette = {
  bg: string;
  panel: string;
  panel2: string;
  text: string;
  muted: string;
  textStrong: string;
  accent: string;
  accentStrong: string;
  green: string;
  amber: string;
  red: string;
  onAccent: string;
};

// Dark is the base :root palette; light re-values the same semantic names from
// the `--light-*` staging block (on-accent stays white in both themes).
const dark: Palette = {
  bg: hexVars["--bg"],
  panel: hexVars["--panel"],
  panel2: hexVars["--panel2"],
  text: hexVars["--text"],
  muted: hexVars["--muted"],
  textStrong: hexVars["--text-strong"],
  accent: hexVars["--accent"],
  accentStrong: hexVars["--accent-strong"],
  green: hexVars["--green"],
  amber: hexVars["--amber"],
  red: hexVars["--red"],
  onAccent: hexVars["--on-accent"],
};
const light: Palette = {
  bg: hexVars["--light-bg"],
  panel: hexVars["--light-panel"],
  panel2: hexVars["--light-panel2"],
  text: hexVars["--light-text"],
  muted: hexVars["--light-muted"],
  textStrong: hexVars["--light-text-strong"],
  accent: hexVars["--light-accent"],
  // Light re-uses its own accent for filled buttons (white text ≥6:1).
  accentStrong: hexVars["--light-accent"],
  green: hexVars["--light-green"],
  amber: hexVars["--light-amber"],
  red: hexVars["--light-red"],
  onAccent: hexVars["--on-accent"],
};

const surfaces = ["bg", "panel", "panel2"] as const;
// Foregrounds painted as normal-size text on the three surfaces (≥4.5:1).
const textForegrounds = ["text", "muted", "textStrong", "accent", "green", "amber", "red"] as const;

describe("semantic token contrast audit (WCAG 2.2 AA)", () => {
  it("test_token_palettes_are_fully_resolved", () => {
    // Guard the parser: every semantic slot must have resolved to a real hex,
    // so a missing/renamed token fails loudly instead of silently skipping.
    for (const [theme, pal] of [
      ["dark", dark],
      ["light", light],
    ] as const) {
      for (const [key, value] of Object.entries(pal)) {
        expect(value, `${theme}.${key} unresolved`).toMatch(/^#[0-9a-fA-F]{3,6}$/);
      }
    }
  });

  it("test_all_semantic_token_pairs_meet_AA", () => {
    for (const [theme, pal] of [
      ["dark", dark],
      ["light", light],
    ] as const) {
      // Text foregrounds on every surface must clear normal-text AA (4.5:1).
      for (const fg of textForegrounds) {
        for (const s of surfaces) {
          const ratio = contrastRatio(pal[fg], pal[s]);
          expect(
            meetsAA(pal[fg], pal[s]),
            `${theme}: ${fg} on ${s} = ${ratio.toFixed(2)} (<4.5)`,
          ).toBe(true);
        }
      }
      // Primary button: white label on the filled accent must clear 4.5:1.
      const btn = contrastRatio(pal.onAccent, pal.accentStrong);
      expect(
        meetsAA(pal.onAccent, pal.accentStrong),
        `${theme}: on-accent on accent-strong = ${btn.toFixed(2)} (<4.5)`,
      ).toBe(true);
      // Accent as a non-text UI mark (focus ring) must clear 3:1 on every surface.
      for (const s of surfaces) {
        const ratio = contrastRatio(pal.accent, pal[s]);
        expect(
          meetsAA(pal.accent, pal[s], { large: true }),
          `${theme}: accent UI on ${s} = ${ratio.toFixed(2)} (<3)`,
        ).toBe(true);
      }
    }
  });
});
