import {
  CLOUD_BASE,
  CLOUD_CIRCLES,
  MARK_VIEWBOX,
  SHIELD_PATH,
  WORDMARK_HEIGHT,
  WORDMARK_PATH,
  WORDMARK_VIEWBOX,
  WORDMARK_WIDTH,
} from "../components/brandArt";
import { BRAND_ACCENT, BRAND_BG, BRAND_MUTED, BRAND_NAME, BRAND_TAGLINE, BRAND_TEXT_STRONG } from "./brand";

/**
 * The OpenGraph / social card (M15.3), factored out of the `opengraph-image`
 * route so it can be unit-tested without booting satori / next-og. Rendered at
 * 1200×630 by `next/og`'s `ImageResponse`.
 *
 * Satori (what next/og uses) only understands a subset of SVG and no CSS masks,
 * so the mark is drawn as POSITIVE shapes: an accent shield with the cloud
 * painted back in the background colour (a "knockout" against the brand bg). The
 * wordmark is the same Inter outline path the app uses — no font is required.
 */

/** The route's declared image dimensions (a standard 1.91:1 social card). */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** next/og emits PNG. */
export const OG_CONTENT_TYPE = "image/png";

/** Alt text for the social image. */
export const OG_ALT = `${BRAND_NAME} — ${BRAND_TAGLINE}`;

const MARK_PX = 148;
const WORDMARK_PX = 82;
const WORDMARK_W = Math.round((WORDMARK_WIDTH / WORDMARK_HEIGHT) * WORDMARK_PX);

/** The social card's visual tree — flexbox + inline SVG only (satori-safe). */
export function OgImage() {
  return (
    <div
      aria-label={OG_ALT}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        background: BRAND_BG,
        padding: "0 96px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        {/* Mark: accent shield with the cloud knocked back out in the bg colour. */}
        <svg width={MARK_PX} height={MARK_PX} viewBox={MARK_VIEWBOX} fill="none">
          <path d={SHIELD_PATH} fill={BRAND_ACCENT} />
          <g fill={BRAND_BG}>
            {CLOUD_CIRCLES.map((c, i) => (
              <circle key={i} cx={c.cx} cy={c.cy} r={c.r} />
            ))}
            <rect x={CLOUD_BASE.x} y={CLOUD_BASE.y} width={CLOUD_BASE.width} height={CLOUD_BASE.height} />
          </g>
        </svg>
        {/* Wordmark: Inter outlines in the strongest text colour. */}
        <svg
          width={WORDMARK_W}
          height={WORDMARK_PX}
          viewBox={WORDMARK_VIEWBOX}
          fill="none"
          style={{ marginLeft: 32 }}
        >
          <path d={WORDMARK_PATH} fill={BRAND_TEXT_STRONG} />
        </svg>
      </div>
      <div style={{ display: "flex", marginTop: 44, color: BRAND_MUTED, fontSize: 36 }}>{BRAND_TAGLINE}</div>
    </div>
  );
}
