"use client";

import { useEffect, useState } from "react";

import Icon, { type IconName } from "./Icon";
import {
  applyTheme,
  nextTheme,
  persistTheme,
  readTheme,
  subscribeSystem,
  type ResolvedTheme,
  type Theme,
} from "../lib/theme";

/** Visible label + rail glyph for each preference. */
const LABELS: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };
const GLYPH: Record<Theme, IconName> = {
  system: "themeSystem",
  light: "themeLight",
  dark: "themeDark",
};

/**
 * Sidebar theme control (M15.6). A single button that cycles the preference
 * system → light → dark → system, stamping `<html data-theme>` and persisting the
 * choice. It mirrors `AppShell`'s collapse pattern: SSR renders the `system`
 * default, then the persisted preference is adopted after mount (the pre-paint
 * script in `layout.tsx` already painted the correct theme, so there is no flash).
 * While following the system it re-resolves live on OS `prefers-color-scheme`
 * changes, and surfaces the resolved theme in its accessible name.
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("dark");

  // Adopt the persisted preference after mount (avoids an SSR/client mismatch).
  useEffect(() => {
    const pref = readTheme();
    setTheme(pref);
    setResolved(applyTheme(pref));
  }, []);

  // While in system mode, track OS scheme changes so the disclosed resolved
  // theme stays accurate (the CSS media query already repaints on its own).
  useEffect(() => {
    if (theme !== "system") return;
    return subscribeSystem(setResolved);
  }, [theme]);

  function cycle() {
    const next = nextTheme(theme);
    setTheme(next);
    setResolved(applyTheme(next));
    persistTheme(next);
  }

  // In system mode, disclose what it currently resolves to (e.g. "System (dark)").
  const hint = theme === "system" ? `System (${resolved})` : LABELS[theme];

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={cycle}
      aria-label={`Theme: ${hint}. Activate to change.`}
      title={hint}
      data-theme-pref={theme}
    >
      <Icon name={GLYPH[theme]} className="nav-ico" />
      <span className="nav-label">{LABELS[theme]}</span>
    </button>
  );
}
