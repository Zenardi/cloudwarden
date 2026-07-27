import "./globals.css";
import type { ReactNode } from "react";
import AppShell from "./components/AppShell";
import { siteMetadata, siteViewport } from "./lib/siteMetadata";

// Site-wide <head> metadata + viewport (M15.3) live in ./lib/siteMetadata so
// they can be unit-tested in isolation. Next 15 reads these named exports.
export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
