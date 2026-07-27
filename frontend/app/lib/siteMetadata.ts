import type { Metadata, Viewport } from "next";

import { BRAND_BG, BRAND_DESCRIPTION, BRAND_NAME } from "./brand";

/**
 * Site-wide `<head>` metadata (M15.3), consumed by the root layout. Kept in its
 * own module so it is unit-testable without pulling in the CSS + AppShell import
 * chain that `layout.tsx` carries.
 *
 * `metadataBase` resolves the relative OG / icon URLs to absolute ones. It reads
 * `NEXT_PUBLIC_SITE_URL` in production and falls back to localhost — a safe,
 * never-throwing default so `new URL()` can't blow up the build.
 */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: BRAND_NAME,
  title: {
    default: BRAND_NAME,
    template: `%s · ${BRAND_NAME}`,
  },
  description: BRAND_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    title: BRAND_NAME,
    description: BRAND_DESCRIPTION,
    url: "/",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${BRAND_NAME} social card` }],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND_NAME,
    description: BRAND_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export const siteViewport: Viewport = {
  // The app is a dark operator UI; theme-color matches the page background so the
  // browser chrome / PWA status bar blends in. Flips with the theme in M15.6.
  themeColor: BRAND_BG,
  colorScheme: "dark",
};
