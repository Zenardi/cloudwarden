import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  colorTokens,
  motion,
  radius,
  shadows,
  spacingScale,
  typeScale,
  zIndex,
} from "./tokens";

// The token layer is authored in CSS (the runtime source of truth) and mirrored
// in tokens.ts (the JS/TS source of truth for components + tests). These tests
// lock both together and assert globals.css consumes the tokens rather than the
// original hard-coded radii/shadows/durations (M15.1 — zero visual regression).
const read = (rel: string): string =>
  readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

const tokensCss = read("../styles/tokens.css");
const globalsCss = read("../globals.css");

// CSS comments carry incidental "#114"-style issue refs and prose hex codes that
// would confuse the raw-value scans; strip them before asserting on real rules.
const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

const declarations = (css: string, prop: string): string[] => {
  const re = new RegExp(`${prop}\\s*:\\s*([^;]+);`, "g");
  const out: string[] = [];
  for (const m of stripComments(css).matchAll(re)) out.push(m[1].trim());
  return out;
};

describe("type scale", () => {
  it("test_type_scale_is_monotonic_and_complete", () => {
    const values = Object.values(typeScale);
    // Foundation ramp must expose the full set of named steps used across the app.
    expect(values.length).toBe(11);
    expect(typeScale).toHaveProperty("base");
    // Strictly increasing — a scale with a flat/backwards step is not a scale.
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
    // Every step is a positive, whole pixel value.
    for (const v of values) {
      expect(v).toBeGreaterThan(0);
      expect(Number.isInteger(v)).toBe(true);
    }
  });
});

describe("spacing scale", () => {
  it("test_spacing_scale_follows_4pt_base", () => {
    const values = Object.values(spacingScale);
    expect(values.length).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < values.length; i++) {
      // Every rung is a multiple of the 4pt base…
      expect(values[i] % 4).toBe(0);
      // …and the scale climbs monotonically.
      if (i > 0) expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });
});

describe("radius / shadow / motion tokens", () => {
  it("test_radius_shadow_motion_tokens_exported", () => {
    // Radius: every audited corner value has a named export…
    for (const key of ["xs", "sm", "bar", "md", "menuItem", "lg", "xl", "pill"]) {
      expect(radius).toHaveProperty(key);
      expect(typeof radius[key as keyof typeof radius]).toBe("number");
    }
    expect(radius.pill).toBeGreaterThan(radius.xl);

    // Elevation: the three real shadows in the app, as CSS strings.
    for (const key of ["drawer", "menu", "cardHover"]) {
      expect(shadows).toHaveProperty(key);
      expect(shadows[key as keyof typeof shadows]).toMatch(/rgba\(/);
    }

    // Motion: duration + easing groups, plus the stagger delay step.
    expect(Object.keys(motion.durations).length).toBeGreaterThanOrEqual(9);
    for (const d of Object.values(motion.durations)) expect(d).toMatch(/m?s$/);
    expect(motion.easings.out).toMatch(/^cubic-bezier\(/);
    expect(motion.delays.stagger).toMatch(/m?s$/);
  });

  it("test_z_index_scale_is_layered", () => {
    // Named layers must stack without arbitrary 999s, low → high.
    const order = [
      zIndex.mobilebar,
      zIndex.sidebar,
      zIndex.scrim,
      zIndex.drawer,
      zIndex.menu,
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i]).toBeGreaterThan(order[i - 1]);
    }
  });
});

describe("semantic colors", () => {
  it("test_semantic_colors_all_defined", () => {
    // Every semantic color name exported from TS must be defined in the CSS layer.
    expect(colorTokens.length).toBeGreaterThan(0);
    for (const name of colorTokens) {
      expect(tokensCss).toMatch(new RegExp(`${name}\\s*:`));
    }
  });
});

describe("globals.css consumes the token layer", () => {
  it("test_globals_css_uses_tokens_not_raw_values", () => {
    // Radius: every corner resolves to a --radius-* token (or an explicit 0 reset).
    for (const value of declarations(globalsCss, "border-radius")) {
      const ok = value === "0" || value.includes("var(--radius");
      expect(ok, `raw border-radius "${value}"`).toBe(true);
    }
    // Shadow: every elevation resolves to a --shadow-* token (or none).
    for (const value of declarations(globalsCss, "box-shadow")) {
      const ok = value === "none" || value.includes("var(--shadow");
      expect(ok, `raw box-shadow "${value}"`).toBe(true);
    }
    // Motion: no raw time literal survives in transition/animation declarations —
    // durations/delays come from --dur-*/--delay-* and easings from --ease-*.
    const timings = [
      ...declarations(globalsCss, "transition"),
      ...declarations(globalsCss, "animation"),
      ...declarations(globalsCss, "animation-delay"),
    ];
    for (const value of timings) {
      expect(value, `raw duration in "${value}"`).not.toMatch(/\d*\.?\d+\s*m?s\b/);
      expect(value, `raw cubic-bezier in "${value}"`).not.toMatch(/cubic-bezier\(/);
    }
  });

  it("test_globals_css_has_no_raw_colors_outside_tokens", () => {
    const css = stripComments(globalsCss);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,6}\b/); // no raw hex
    expect(css).not.toMatch(/\brgba?\(/); // no raw rgb/rgba (moved into tokens)
  });

  it("test_globals_css_defines_no_tokens_itself", () => {
    // Single source of truth: the :root token block lives only in tokens.css.
    expect(stripComments(globalsCss)).not.toMatch(/:root/);
    expect(stripComments(tokensCss)).toMatch(/:root/);
  });
});

describe("token integrity", () => {
  it("test_no_duplicate_token_keys", () => {
    // The light theme (M15.6) intentionally re-declares the base token names
    // under its own selector, so uniqueness is enforced *within each rule block*
    // rather than across the whole file. Innermost `{…}` bodies never nest braces.
    const blocks = [...stripComments(tokensCss).matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]);
    expect(blocks.length).toBeGreaterThan(0);
    let scanned = 0;
    for (const body of blocks) {
      const defs = [...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
      scanned += defs.length;
      // No property is defined twice inside the same block.
      expect(new Set(defs).size, `duplicate token in block: ${defs.join(", ")}`).toBe(
        defs.length,
      );
    }
    // Sanity: we actually scanned real declarations.
    expect(scanned).toBeGreaterThan(0);
  });
});
