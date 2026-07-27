import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BRAND_ACCENT, BRAND_BG, BRAND_NAME } from "./lib/brand";
import { OG_SIZE, OgImage } from "./lib/og";
// The route module only re-exports the plain metadata + a thin ImageResponse
// wrapper; the visual tree lives in ./lib/og so it can be rendered here without
// invoking satori/next-og.
import { alt, contentType, size } from "./opengraph-image";

describe("opengraph image (M15.3)", () => {
  it("test_og_route_declares_png_1200x630", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(OG_SIZE).toEqual(size);
  });

  it("test_og_alt_names_the_brand", () => {
    expect(alt).toContain(BRAND_NAME);
  });

  it("test_og_image_renders_brand", () => {
    const { container } = render(<OgImage />);
    // the mark (an SVG with the shield path) and the wordmark path are both drawn
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll("path").length).toBeGreaterThanOrEqual(2);
    const html = container.innerHTML;
    // painted on the brand background, mark tinted with the brand accent
    expect(html).toContain(BRAND_BG);
    expect(html).toContain(BRAND_ACCENT);
    // the card is labelled with the brand name (accessible + alt text)
    expect(html).toContain(BRAND_NAME);
  });
});
