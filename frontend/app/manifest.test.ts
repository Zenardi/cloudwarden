import { describe, expect, it } from "vitest";

import { BRAND_NAME } from "./lib/brand";
import manifest from "./manifest";

// M15.3 — the PWA web app manifest (Next serves this at /manifest.webmanifest).
// These tests are the contract: an installable, brand-coloured manifest with the
// icon set (192 / 512 / maskable) a home-screen install needs.
describe("web app manifest (M15.3)", () => {
  const m = manifest();

  it("test_manifest_has_name_and_short_name", () => {
    expect(m.name).toBe(BRAND_NAME);
    expect(m.short_name).toBe(BRAND_NAME);
    expect(m.description && m.description.length).toBeGreaterThan(0);
  });

  it("test_manifest_has_brand_colors", () => {
    // background + theme colours are concrete brand hexes (mirrors M15.1 tokens),
    // never empty — an installed app paints its splash/chrome with these.
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("test_manifest_is_standalone_installable", () => {
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
  });

  it("test_manifest_has_192_512_and_maskable_icons", () => {
    const icons = m.icons ?? [];
    const sizeSet = new Set(icons.map((i) => i.sizes));
    expect(sizeSet.has("192x192")).toBe(true);
    expect(sizeSet.has("512x512")).toBe(true);
    // at least one maskable icon so Android/desktop mask the corners cleanly
    expect(icons.some((i) => (i.purpose ?? "").includes("maskable"))).toBe(true);
    // every icon points at a real, absolute public asset
    for (const i of icons) {
      expect(i.src).toMatch(/^\/.+\.(png|svg)$/);
      expect(i.type).toMatch(/^image\/(png|svg\+xml)$/);
    }
  });
});
