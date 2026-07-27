import type { ReactNode } from "react";

/**
 * CloudWarden's shared line-icon system (M15.4). A single `Icon` component driven
 * by the typed `ICONS` registry — the one source of truth for the app's monochrome
 * icons. Everything is drawn on a `0 0 24 24` grid with a `1.75` stroke in
 * `currentColor` and round caps, so icons theme for free and stay visually
 * consistent (deliberately plain operator-tool affordances, not illustrated).
 *
 * Bodies were lifted verbatim from the former per-component inline SVGs (the Nav
 * `PATHS`, the refresh spinner, the row-actions kebab) so the migration is a
 * pixel-for-pixel no-op. To add an icon: extend `IconName`, add its path body to
 * `ICONS`, and reference it by name. See `docs/frontend-icons.md`.
 */

export type IconName =
  | "overview" | "costs" | "recommendations" | "budgets" | "kubernetes" | "policies" | "collections"
  | "bindings" | "compliance" | "waivers" | "guardrails" | "iamRisk" | "remediation" | "runs" | "executions"
  | "events" | "assets" | "subscriptions" | "accountGroups" | "notifications"
  | "audit" | "chevronLeft" | "close" | "menu"
  // Non-nav glyphs the migrated components need:
  | "refresh" | "kebab"
  // Theme-toggle glyphs (M15.6): one per preference (system | light | dark).
  | "themeSystem" | "themeLight" | "themeDark";

/**
 * Icon bodies (the SVG children only — the `<svg>` wrapper is supplied by `Icon`).
 * Stroked glyphs unless noted; `kebab` is a filled glyph (see the `filled` prop).
 */
export const ICONS: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" />
    </>
  ),
  costs: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M5 9v6M19 9v6" />
    </>
  ),
  recommendations: (
    <>
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 00-4 10.5c.7.6 1 1 1 2h6c0-1 .3-1.4 1-2A6 6 0 0012 3z" />
    </>
  ),
  budgets: (
    <>
      <path d="M3 7h15a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <path d="M3 7V6a2 2 0 012-2h11" />
      <circle cx="16.5" cy="12.5" r="1.5" />
    </>
  ),
  kubernetes: (
    <>
      <path d="M12 2.6l8 4.6v9.6l-8 4.6-8-4.6V7.2z" />
      <path d="M12 8v4l3.2 2M12 12l-3.2 2" />
    </>
  ),
  policies: <path d="M12 3l7 3v5c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z" />,
  collections: (
    <>
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 12l9 5 9-5" />
      <path d="M3 16l9 5 9-5" />
    </>
  ),
  bindings: (
    <>
      <path d="M9 15l6-6" />
      <path d="M11 6l1-1a3.5 3.5 0 015 5l-2 2" />
      <path d="M13 18l-1 1a3.5 3.5 0 01-5-5l2-2" />
    </>
  ),
  compliance: (
    <>
      <rect x="6" y="4" width="12" height="17" rx="2" />
      <path d="M9 4a3 3 0 016 0" />
      <path d="M9 13l2 2 4-4" />
    </>
  ),
  remediation: (
    <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.1-3.1a6 6 0 01-7.9 7.9l-6.3 6.3a2.1 2.1 0 01-3-3l6.3-6.3a6 6 0 017.9-7.9z" />
  ),
  waivers: (
    <>
      <path d="M4 8a1 1 0 011-1h14a1 1 0 011 1v2a2 2 0 000 4v2a1 1 0 01-1 1H5a1 1 0 01-1-1v-2a2 2 0 000-4z" />
      <path d="M12 8v8" />
    </>
  ),
  guardrails: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9.5 12l2 2 3.5-4" />
    </>
  ),
  iamRisk: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <circle cx="12" cy="10.5" r="1.8" />
      <path d="M12 12.3v2.7" />
    </>
  ),
  runs: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l5 3.5-5 3.5z" />
    </>
  ),
  executions: <path d="M3 12h4l2.5-7 4 14 2.5-7H21" />,
  events: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.6 6h.01M3.6 12h.01M3.6 18h.01" />
    </>
  ),
  assets: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </>
  ),
  subscriptions: <path d="M7 18a4 4 0 01-.5-7.97 5.5 5.5 0 0110.6-1.5A3.5 3.5 0 0116.5 18H7z" />,
  accountGroups: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0111 0" />
      <path d="M16 5.3a3 3 0 010 5.4" />
      <path d="M18.5 20a5.5 5.5 0 00-3-4.9" />
    </>
  ),
  notifications: (
    <>
      <path d="M6 9a6 6 0 1112 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z" />
      <path d="M10 20a2 2 0 004 0" />
    </>
  ),
  audit: (
    <>
      <path d="M3 12a9 9 0 109-9 9 9 0 00-8 5" />
      <path d="M3 4v4h4" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  // Circular-arrows glyph for the Refresh control; spins while a fetch is in flight.
  refresh: (
    <>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 4v5h-5" />
    </>
  ),
  // Row "more actions" trigger — three solid dots (a filled glyph).
  kebab: (
    <>
      <circle cx="12" cy="5" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="12" cy="19" r="1.7" />
    </>
  ),
  // Theme = system: a monitor (follow the OS setting).
  themeSystem: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  // Theme = light: a sun.
  themeLight: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </>
  ),
  // Theme = dark: a crescent moon.
  themeDark: <path d="M20 14.5A8 8 0 019.5 4 7 7 0 1020 14.5z" />,
};

export interface IconProps {
  /** Registry key. An unregistered name renders nothing (no throw). */
  name: IconName;
  /** Rendered box in px (width = height). Defaults to 18 (the nav rail size). */
  size?: number;
  /** Stroke weight for stroked glyphs. Defaults to 1.75 (the system default). */
  strokeWidth?: number;
  /** Solid-fill glyphs (e.g. the kebab) rather than the stroked default. */
  filled?: boolean;
  /**
   * Accessible name for a meaningful, standalone icon → `role="img"` + a `<title>`.
   * Omit for decorative icons (the default), which are `aria-hidden`.
   */
  title?: string;
  className?: string;
}

/**
 * Render a registered icon. Decorative (`aria-hidden`) by default; pass `title`
 * to expose an accessible name. Returns `null` for an unknown name so a missing
 * glyph can never crash the surrounding UI.
 */
export default function Icon({
  name,
  size = 18,
  strokeWidth = 1.75,
  filled = false,
  title,
  className,
}: IconProps) {
  const body = ICONS[name];
  if (!body) return null;

  const label = title ? <title>{title}</title> : null;
  const role = title ? "img" : undefined;
  const ariaHidden = title ? undefined : true;

  if (filled) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        role={role}
        aria-hidden={ariaHidden}
      >
        {label}
        {body}
      </svg>
    );
  }

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={role}
      aria-hidden={ariaHidden}
    >
      {label}
      {body}
    </svg>
  );
}
