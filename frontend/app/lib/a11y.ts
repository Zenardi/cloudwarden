/**
 * WCAG 2.2 contrast utilities (M15.7). Pure, DOM-free functions so they run in
 * unit tests and at build time: the automated guard that every semantic token
 * pair clears AA (see a11y.test.ts) and the reference math behind the contrast
 * table in docs/accessibility.md. axe-core covers roles/names/structure; it
 * cannot measure color in jsdom, so contrast lives here instead.
 */

/** WCAG 1.4.3 minimum contrast for normal-size text. */
export const AA_NORMAL = 4.5;
/** WCAG 1.4.3 large-text and 1.4.11 non-text-UI minimum contrast. */
export const AA_LARGE = 3;

/** Parse a `#rgb` or `#rrggbb` string into 0–255 [r, g, b] channels. */
function channels(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/** Linearize one 0–255 sRGB channel to its 0–1 linear value (WCAG formula). */
function linearize(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance (0 = black … 1 = white) per WCAG 2.x. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** Contrast ratio between two colors (1–21), order-independent. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Does the foreground/background pair meet WCAG 2.2 AA? `large` relaxes the bar
 * to 3:1 — for large text (≥18.66px bold / ≥24px) or non-text UI (§1.4.11).
 */
export function meetsAA(fg: string, bg: string, opts: { large?: boolean } = {}): boolean {
  return contrastRatio(fg, bg) >= (opts.large ? AA_LARGE : AA_NORMAL);
}
