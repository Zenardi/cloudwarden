"use client";

import { useId } from "react";

import {
  CLOUD_BASE,
  CLOUD_CIRCLES,
  MARK_VIEWBOX,
  SHIELD_PATH,
  WORDMARK_HEIGHT,
  WORDMARK_PATH,
  WORDMARK_VIEWBOX,
  WORDMARK_WIDTH,
} from "./brandArt";

/**
 * CloudWarden brand identity (M15.2). A geometric shield with a cloud knocked
 * out of it ("Cloud" + "Warden") plus a "CloudWarden" wordmark set in Inter and
 * flattened to outline paths. Everything is pure `currentColor` SVG — no raster,
 * no emoji, no font dependency — so the brand themes for free (M15.6) and scales
 * crisply from a 16px favicon to a large lockup. Geometry lives in `./brandArt`.
 */

/** Product name — the accessible name of every non-decorative brand mark. */
export const BRAND_NAME = "CloudWarden";

export type BrandVariant = "mark" | "wordmark" | "lockup";

export interface BrandProps {
  /** Which form to render. Defaults to the full lockup (mark + wordmark). */
  variant?: BrandVariant;
  /** Mark height in px (wordmark scales to match). Sensible per-variant default. */
  size?: number;
  /** Accessible name. Defaults to "CloudWarden". */
  title?: string;
  /** Decorative use (e.g. beside visible brand text) → removed from the a11y tree. */
  decorative?: boolean;
  className?: string;
}

// Per-variant default heights, tuned so the sidebar lockup sits comfortably.
const DEFAULT_MARK = 22;
const DEFAULT_WORDMARK = 18;
// In the lockup the wordmark reads best at ~0.62 of the mark height.
const LOCKUP_WORDMARK_RATIO = 0.62;
const WORDMARK_ASPECT = WORDMARK_WIDTH / WORDMARK_HEIGHT;

/**
 * The a11y contract in one place: expose a single `img` with an accessible name,
 * OR hide the element entirely when it is purely decorative.
 */
function a11y(decorative: boolean, title: string) {
  return decorative
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": title } as const);
}

/** The mark on its own — a shield with a cloud negative space. */
export function Logo({
  size = DEFAULT_MARK,
  title = BRAND_NAME,
  decorative = false,
  className,
}: BrandProps) {
  // Unique per instance so several marks on one page never collide on the mask id.
  const maskId = `cw-cloud-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      width={size}
      height={size}
      fill="currentColor"
      className={className}
      {...a11y(decorative, title)}
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="#fff" />
        <g fill="#000">
          {CLOUD_CIRCLES.map((c, i) => (
            <circle key={i} cx={c.cx} cy={c.cy} r={c.r} />
          ))}
          <rect x={CLOUD_BASE.x} y={CLOUD_BASE.y} width={CLOUD_BASE.width} height={CLOUD_BASE.height} />
        </g>
      </mask>
      <path d={SHIELD_PATH} mask={`url(#${maskId})`} />
    </svg>
  );
}

/** The wordmark on its own — "CloudWarden" as Inter outlines (no font dependency). */
export function Wordmark({
  size = DEFAULT_WORDMARK,
  title = BRAND_NAME,
  decorative = false,
  className,
}: BrandProps) {
  const width = Math.round(WORDMARK_ASPECT * size * 10) / 10;
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      width={width}
      height={size}
      fill="currentColor"
      className={className}
      {...a11y(decorative, title)}
    >
      <path d={WORDMARK_PATH} />
    </svg>
  );
}

/** The full lockup — mark + wordmark exposing a SINGLE accessible name. */
function Lockup({
  size = DEFAULT_MARK,
  title = BRAND_NAME,
  decorative = false,
  className,
}: BrandProps) {
  const wordmarkSize = Math.round(size * LOCKUP_WORDMARK_RATIO);
  return (
    <span className={["brand", className].filter(Boolean).join(" ")} {...a11y(decorative, title)}>
      {/* The inner marks are decorative — the container carries the one name, so a
          collapsed rail (wordmark hidden via CSS) stays labelled by the mark. */}
      <Logo size={size} decorative className="brand-mark" />
      <Wordmark size={wordmarkSize} decorative className="brand-name" />
    </span>
  );
}

/**
 * CloudWarden brand. `variant` selects the mark, the wordmark, or the full lockup
 * (the default — and the fallback for any unrecognised variant).
 */
export function Brand({ variant = "lockup", ...rest }: BrandProps) {
  if (variant === "mark") return <Logo {...rest} />;
  if (variant === "wordmark") return <Wordmark {...rest} />;
  return <Lockup {...rest} />;
}

export default Brand;
