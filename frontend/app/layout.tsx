import "./globals.css";
import type { ReactNode } from "react";
import AppShell from "./components/AppShell";
import { siteMetadata, siteViewport } from "./lib/siteMetadata";
import { NO_FLASH_SCRIPT } from "./lib/theme";

// Site-wide <head> metadata + viewport (M15.3) live in ./lib/siteMetadata so
// they can be unit-tested in isolation. Next 15 reads these named exports.
export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: the pre-paint script below stamps `data-theme` on
    // <html> before React hydrates, so the server markup (no attribute) and the
    // hydrated DOM differ by design — this suppresses that one expected mismatch.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* No-flash theming (M15.6): resolve and paint the persisted theme before
            first paint, so there is never a flash of the wrong theme on load. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
