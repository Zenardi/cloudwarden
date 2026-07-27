# CloudWarden frontend design system

The single source of truth for the app's visual language. Introduced in **M15.1**
as the foundation the rest of the M15 milestone (brand, components, theming,
accessibility) builds on.

Two files stay in lock-step:

| File | Role |
| --- | --- |
| [`frontend/app/styles/tokens.css`](../frontend/app/styles/tokens.css) | The **runtime** source of truth. CSS custom properties on `:root`, imported first by `globals.css`. |
| [`frontend/app/lib/tokens.ts`](../frontend/app/lib/tokens.ts) | The **TypeScript** mirror. Components and tests import these constants for the same values. |

`frontend/app/lib/tokens.test.ts` asserts the two agree and that `globals.css`
consumes tokens rather than raw values, so drift is caught in CI.

> **Zero visual change:** M15.1 only *named* values that were already hard-coded
> and repeated across `globals.css`. Every token is a 1:1 lift — no pixel,
> colour, radius, shadow, or timing changed.

## Color

Raw palette (dark theme — a light theme lands in M15.6, overriding these same
names):

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0f1420` | app background |
| `--panel` | `#171e2e` | cards, tables, panels |
| `--panel2` | `#1e2740` | raised/hover surfaces, inputs' menu bg |
| `--border` | `#2a3550` | hairlines, dividers |
| `--text` | `#e6ecff` | body text |
| `--muted` | `#9aa7c7` | secondary text, labels |
| `--accent` | `#4f8cff` | links, primary actions, focus |
| `--green` | `#3fb968` | success / savings |
| `--amber` | `#e0a44a` | warning / medium severity |
| `--red` | `#e86b6d` | error / high severity (AA-checked) |

Semantic colours (role-named so components never hard-code a hex):

| Token | Value | Use |
| --- | --- | --- |
| `--text-strong` | `#fff` | strongest text — brand names |
| `--on-accent` | `#fff` | text/icon over an accent-filled surface |
| `--scrim` | `rgba(4,7,14,.55)` | dimming layer behind the mobile drawer |

## Light theme & theming (M15.6)

CloudWarden ships **light**, **dark**, and **system** (follow-the-OS) themes. Dark
is the default `:root`; the light theme **overrides the same semantic color token
names** under two entry points in `tokens.css`, so every component themes for free
(they only ever read `var(--…)`):

```css
:root[data-theme="light"] { /* explicit choice */ }
@media (prefers-color-scheme: light) {
  :root[data-theme="system"] { /* OS-driven, zero JS */ }
}
```

**How it resolves.** The *preference* (`system | light | dark`) lives on
`<html data-theme>`, not the resolved value. `light`/`dark` paint via the attribute
selector; `system` defers to the OS media query, so an OS change repaints with no
JavaScript. The resolver, persistence (`localStorage["cw.theme"]`, mirroring
`AppShell`'s collapse pattern), and the `ThemeToggle` control live in
[`app/lib/theme.ts`](../frontend/app/lib/theme.ts) /
[`app/components/ThemeToggle.tsx`](../frontend/app/components/ThemeToggle.tsx).

**No flash.** A tiny inline script (`NO_FLASH_SCRIPT`) in `<head>` stamps
`data-theme` from the persisted preference *before first paint*; `<html>` carries
`suppressHydrationWarning` for the one intended server/client attribute mismatch.
Each theme also sets `color-scheme` so native controls, scrollbars and the canvas
match.

**Light palette** (hue identity preserved from dark; staged once as `--light-*` in
`tokens.css`, then remapped):

| Token | Light value | Token | Light value |
| --- | --- | --- | --- |
| `--bg` | `#f5f7fb` | `--muted` | `#55617d` |
| `--panel` | `#ffffff` | `--accent` | `#2159c9` |
| `--panel2` | `#eef2f9` | `--green` | `#0f7a3e` |
| `--border` | `#d3dbea` | `--amber` | `#8a5a12` |
| `--text` | `#16203a` | `--red` | `#c62f37` |
| `--text-strong` | `#0b1020` | `--scrim` | `rgba(15,20,32,.35)` |

**WCAG AA contrast** — every text/surface pair clears **4.5:1** (worst case across
`--bg` / `--panel` / `--panel2`):

| Foreground | Min ratio | Foreground | Min ratio |
| --- | --- | --- | --- |
| `--text` | 14.4 : 1 | `--accent` (link) | 5.6 : 1 |
| `--text-strong` | 16.9 : 1 | `--green` | 4.8 : 1 |
| `--muted` | 5.5 : 1 | `--amber` | 5.3 : 1 |
| `--on-accent` on `--accent` | 6.3 : 1 | `--red` | 4.8 : 1 |

`--border` is a decorative hairline (not a text pair), matching the dark theme's
low-contrast divider language; surface separation comes from the `--bg` / `--panel`
/ `--panel2` steps.

## Type scale

Body size is `--fs-base` (14px). The ramp is strictly ascending; mirror in TS is
`typeScale`.

| Token | px | Token | px |
| --- | --- | --- | --- |
| `--fs-3xs` | 10 | `--fs-md` | 15 |
| `--fs-2xs` | 11 | `--fs-lg` | 17 |
| `--fs-xs` | 12 | `--fs-xl` | 20 |
| `--fs-sm` | 13 | `--fs-2xl` | 24 |
| `--fs-base` | 14 | `--fs-3xl` | 26 |
| | | `--fs-4xl` | 28 |

Line heights: `--lh-tight` 1.4, `--lh-base` 1.5, `--lh-relaxed` 1.7.

## Spacing (4pt base)

`--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 24
· `--space-6` 32. Mirror: `spacingScale`.

## Radius

| Token | px | Use |
| --- | --- | --- |
| `--radius-xs` | 3 | legend swatches |
| `--radius-sm` | 4 | inline highlight, focus-ring rounding |
| `--radius-bar` | 5 | chart column top caps |
| `--radius-md` | 6 | skeleton blocks |
| `--radius-menu-item` | 7 | overflow-menu rows |
| `--radius-lg` | 8 | buttons, inputs, nav links, tiles, controls |
| `--radius-xl` | 10 | cards, tables, panels, menus, forms |
| `--radius-pill` | 999 | badges, chips, tracks, scope tags |

`--radius-bar` and `--radius-menu-item` sit between scale steps; they are kept 1:1
for now and are candidates to snap onto the ladder in a later visual pass.

## Elevation

| Token | Value | Use |
| --- | --- | --- |
| `--shadow-drawer` | `2px 0 24px rgba(0,0,0,.4)` | mobile off-canvas drawer |
| `--shadow-menu` | `0 10px 30px rgba(0,0,0,.45)` | overflow menu |
| `--shadow-card-hover` | `0 8px 22px -10px rgba(0,0,0,.55)` | KPI card hover lift |

## Motion

Durations: `--dur-fast` .12s · `--dur-control` .15s · `--dur-hover` .16s ·
`--dur-shell` .18s · `--dur-drawer` .22s · `--dur-rise` .4s · `--dur-grow` .45s ·
`--dur-spin` .8s · `--dur-shimmer` 1.3s. Delay step: `--delay-stagger` .06s.

Easing: `--ease-out` `cubic-bezier(.22,1,.36,1)` (signature spatial ease) ·
`--ease-standard` `ease` · `--ease-in-out` · `--ease-linear`.

All motion is already gated behind `prefers-reduced-motion` in `globals.css`.

## Z-index

Semantic layers, low → high: `--z-mobilebar` 90 · `--z-sidebar` 100 · `--z-scrim`
190 · `--z-drawer` 200 · `--z-menu` 210. No arbitrary `999`s.

## Usage rules

**Do**

- Reach for a token for every colour, radius, shadow, duration, easing, and
  z-index — in `globals.css` and in any new component styles.
- Import from `app/lib/tokens.ts` when a component needs a value in TS/JSX.
- Add a new token (in *both* files) when a genuinely new value is needed, and
  extend `tokens.test.ts`.

**Don't**

- Don't write a raw hex, `rgba()`, `px` radius, or `s`/`ms` duration into
  `globals.css` — the test suite fails on raw radii/shadows/timings.
- Don't define tokens anywhere but `tokens.css` (single source of truth); the
  `:root` block lives there only.
- Don't change a value in one file without the other — they must stay 1:1.
