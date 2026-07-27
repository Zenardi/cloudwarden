import { OG_ALT, OG_CONTENT_TYPE, OG_SIZE, OgImage } from "./lib/og";

// Next OpenGraph image route (M15.3). The visual tree + metadata live in
// `./lib/og` so they stay unit-testable; this file is the thin `next/og`
// binding Next's file convention expects. `next/og` is imported lazily inside
// the handler so importing this module (e.g. in tests) never boots satori.

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OpengraphImage() {
  const { ImageResponse } = await import("next/og");
  return new ImageResponse(<OgImage />, { ...size });
}
