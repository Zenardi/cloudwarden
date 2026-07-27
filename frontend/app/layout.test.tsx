import { describe, expect, it } from "vitest";

import { BRAND_NAME } from "./lib/brand";
// The root layout re-exports these verbatim as its `metadata` / `viewport`
// (see layout.tsx). Testing the source module keeps the test free of the CSS +
// AppShell import chain while still asserting exactly what Next ships in <head>.
import { siteMetadata as metadata, siteViewport as viewport } from "./lib/siteMetadata";

describe("root layout metadata (M15.3)", () => {
  it("test_metadata_base_has_safe_default", () => {
    // Absolute origin so OG/twitter/icon URLs resolve; localhost is the safe,
    // never-throwing fallback when NEXT_PUBLIC_SITE_URL is unset.
    expect(metadata.metadataBase).toBeInstanceOf(URL);
    expect(metadata.metadataBase?.protocol).toMatch(/^https?:$/);
  });

  it("test_application_name_and_title_are_brand", () => {
    expect(metadata.applicationName).toBe(BRAND_NAME);
    expect(JSON.stringify(metadata.title)).toContain(BRAND_NAME);
  });

  it("test_icons_declare_svg_favicon_and_apple", () => {
    const icons = JSON.stringify(metadata.icons ?? {});
    expect(icons).toContain(".svg"); // modern SVG favicon
    expect(icons).toContain("favicon.ico"); // legacy fallback
    expect(icons.toLowerCase()).toContain("apple"); // apple-touch-icon
  });

  it("test_theme_color_is_a_brand_hex", () => {
    // Next 15 moved themeColor onto the viewport export.
    const tc = viewport.themeColor;
    const value =
      typeof tc === "string" ? tc : Array.isArray(tc) ? tc[0]?.color : JSON.stringify(tc);
    expect(String(value)).toMatch(/#[0-9a-f]{6}/i);
  });

  it("test_open_graph_is_populated", () => {
    const og = metadata.openGraph;
    expect(og).toBeTruthy();
    expect(og?.title).toBeTruthy();
    expect(og?.description).toBeTruthy();
    expect(og?.siteName).toBe(BRAND_NAME);
    expect((og as { type?: string }).type).toBe("website");
    // at least one social image is declared
    expect(JSON.stringify(og?.images ?? [])).toContain("opengraph-image");
  });

  it("test_twitter_card_is_populated", () => {
    const tw = metadata.twitter as { card?: string; title?: string } | undefined;
    expect(tw?.card).toBe("summary_large_image");
    expect(tw?.title).toBeTruthy();
  });

  it("test_manifest_is_linked", () => {
    expect(metadata.manifest).toBe("/manifest.webmanifest");
  });
});
