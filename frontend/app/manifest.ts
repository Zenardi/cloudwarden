import type { MetadataRoute } from "next";

import { BRAND_BG, BRAND_DESCRIPTION, BRAND_NAME, BRAND_SHORT_NAME } from "./lib/brand";

/**
 * PWA web app manifest (M15.3). Next serves this at `/manifest.webmanifest`
 * (linked from the root layout metadata). It makes CloudWarden installable to a
 * home screen with brand-coloured chrome and the full icon set — a plain 192,
 * a plain 512, and a 512 `maskable` so Android/desktop can safely round it.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_SHORT_NAME,
    description: BRAND_DESCRIPTION,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: BRAND_BG,
    theme_color: BRAND_BG,
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any", purpose: "any" },
      { src: "/icons/icon-192.png", type: "image/png", sizes: "192x192", purpose: "any" },
      { src: "/icons/icon-512.png", type: "image/png", sizes: "512x512", purpose: "any" },
      { src: "/icons/maskable-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
    ],
  };
}
