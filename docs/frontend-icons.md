# CloudWarden icon system (M15.4)

CloudWarden's line icons are a **single `Icon` component driven by a typed `ICONS`
registry** — [`frontend/app/components/Icon.tsx`](../frontend/app/components/Icon.tsx).
It is the one source of truth for the app's monochrome iconography. Before M15.4
icons were inline SVG path literals copy-pasted into individual components (a
`PATHS` record in `Nav.tsx`, the refresh spinner in `page.tsx`, the kebab in
`RowActionsMenu.tsx`), so the shared style drifted and nothing was tested. M15.4
lifts those bodies **verbatim** into one registry — a pixel-for-pixel no-op — and
routes every consumer through `Icon`.

## The style

Every glyph is drawn on a **`0 0 24 24`** grid and, by default, painted as a
**`1.75`-weight stroke in `currentColor`** with round caps and joins. Because the
fill/stroke is `currentColor`, icons inherit the surrounding text colour and theme
for free (M15.6). They are deliberately plain operator-tool affordances — not
illustrated or playful.

## Usage

```tsx
import Icon from "@/app/components/Icon";

// Decorative (the default) — aria-hidden, no accessible name.
<Icon name="costs" className="nav-ico" />

// Meaningful & standalone — opt in to an accessible name (role="img" + <title>).
<Icon name="audit" title="Audit log" />

// Non-default size / stroke (e.g. the refresh spinner).
<Icon name="refresh" className="spin-ico" size={15} strokeWidth={1.9} />

// Solid-fill glyph (the kebab is dots, not strokes).
<Icon name="kebab" filled />
```

### Props

| Prop          | Type        | Default | Purpose                                                            |
| ------------- | ----------- | ------- | ------------------------------------------------------------------ |
| `name`        | `IconName`  | —       | Registry key. An **unregistered name renders `null`** (never throws). |
| `size`        | `number`    | `18`    | Rendered box in px (`width` = `height`). The `24` grid is fixed.    |
| `strokeWidth` | `number`    | `1.75`  | Stroke weight for stroked glyphs.                                   |
| `filled`      | `boolean`   | `false` | Paint as a solid `currentColor` fill instead of a stroke.          |
| `title`       | `string`    | —       | Accessible name → `role="img"` + a `<title>`. Omit for decorative. |
| `className`   | `string`    | —       | Hook for sizing/animation CSS (e.g. `nav-ico`, `spin-ico`).        |

## Accessibility

- **Decorative by default.** With no `title`, the `<svg>` is `aria-hidden="true"`
  and carries no `role`, so an icon that merely decorates an adjacent text label
  (nav links, buttons with visible text) is not announced twice.
- **Meaningful icons opt in.** When an icon is the *only* content of a control, or
  conveys information on its own, pass `title` — it sets `role="img"` and renders a
  `<title>` child that supplies the accessible name (and a native hover tooltip).

## The icon set

Names lifted from the former `Nav.tsx` `PATHS` (navigation), plus the chrome and
non-nav glyphs the migrated components needed:

- **Navigation** — `overview`, `costs`, `recommendations`, `budgets`, `kubernetes`,
  `policies`, `collections`, `bindings`, `compliance`, `waivers`, `guardrails`,
  `iamRisk`, `remediation`, `runs`, `executions`, `events`, `assets`,
  `subscriptions`, `accountGroups`, `notifications`, `audit`.
- **Chrome** — `chevronLeft` (collapse), `close` (mobile drawer), `menu`
  (hamburger, re-exported as `MenuIcon` for `AppShell`).
- **Non-nav** — `refresh` (circular-arrows spinner on the Overview refresh control;
  the `spin-ico` class animates it), `kebab` (`filled` — the row "more actions"
  trigger).

## Adding an icon

1. Add the name to the `IconName` union in `Icon.tsx`.
2. Add its body to `ICONS` — the **SVG children only** (`<path>`/`<rect>`/`<circle>`
   …); `Icon` supplies the `<svg>` wrapper. Draw on the `0 0 24 24` grid and rely on
   `currentColor` (no hard-coded fills), matching the existing glyphs. Use a solid
   shape only for a genuinely filled icon and render it with `filled`.
3. Reference it: `<Icon name="yourIcon" … />`. The `test_all_registered_icon_names_render`
   spec automatically covers it; add a targeted assertion if it has special
   behaviour.

## Testing

`Icon.test.tsx` (Testing Library + jsdom) is the contract: it renders a named path,
renders **every** registered name, asserts the decorative default and the `title`
opt-in, checks `size`/`strokeWidth`/`filled`, **locks the nav glyph's full attribute
set so the migration stays byte-stable**, and confirms an unknown name yields `null`
without throwing. `Icon.tsx` is on the `vitest.config.ts` coverage allowlist at
100 %.
