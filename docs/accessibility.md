# Accessibility (WCAG 2.2 AA)

CloudWarden's web UI targets **WCAG 2.2 Level AA**. This page is the conformance
statement, the audit method, the measured contrast of every semantic token pair,
and the known limitations. It was introduced with **M15.7** and is kept honest by
automated tests that fail the build on a regression.

## Conformance statement

The CloudWarden frontend (`frontend/`) **substantially conforms** to WCAG 2.2 AA.
Every finding from the M15.7 audit was either fixed or explicitly noted below.
Conformance is enforced continuously, not asserted once:

- **axe-core** runs in the test suite against the key screens and the app shell —
  zero violations is a gate (`npm run test:cov`).
- **Contrast** for every semantic color-token pair is computed from the token
  source of truth and asserted ≥ AA, in **both** the dark and light themes.
- **Focus management** for the mobile drawer and the row overflow menu is covered
  by keyboard-interaction tests.

## Method

Automated a11y assertions live beside the component tests (jsdom + Testing
Library + `jest-axe`):

| What | Where | Rule source |
|------|-------|-------------|
| No axe violations — Overview, Costs, Login | `app/components/__a11y__/pages.test.tsx` | axe-core, WCAG 2.x A/AA tags |
| No axe violations — app shell + overflow menu | `app/components/__a11y__/shell.test.tsx` | axe-core, WCAG 2.x A/AA tags |
| A seeded violation IS caught (gate proof) | `app/components/__a11y__/pages.test.tsx` | axe-core |
| Contrast math + token-pair audit | `app/lib/a11y.test.ts` → `app/lib/a11y.ts` | WCAG §1.4.3 / §1.4.11 |
| Drawer traps focus, `Esc` closes + restores | `app/components/__a11y__/shell.test.tsx` | WCAG §2.1.2 / §2.4.3 |
| Menu arrow-key roving | `app/components/__a11y__/shell.test.tsx` | WAI-ARIA menu pattern |

axe runs with `runOnly` scoped to the WCAG 2.x A/AA tags. The best-practice rules
(`region`, `landmark-one-main`, `heading-order`) assume a full document and would
be false positives when a page or the shell is rendered in isolation under jsdom.

> **Why contrast is a separate, code-level check.** axe-core cannot measure color
> contrast under jsdom (no layout/canvas), so it reports color-contrast as
> *incomplete*, never as a violation. Contrast is therefore proven by
> `app/lib/a11y.ts` against the real hex values parsed out of `app/styles/tokens.css`
> — a token edit that regresses any pair fails `test_all_semantic_token_pairs_meet_AA`.

## Contrast — semantic token pairs

Worst-case contrast ratio of each foreground token across the three surfaces
(`--bg`, `--panel`, `--panel2`). AA requires **4.5:1** for normal text and **3:1**
for large text / non-text UI. Every pair clears the normal-text bar in both themes.

| Foreground | Dark (worst of 3 surfaces) | Light (worst of 3 surfaces) |
|------------|:--------------------------:|:---------------------------:|
| `--text` | 12.5:1 | 14.4:1 |
| `--text-strong` | 14.8:1 | 16.9:1 |
| `--muted` | 6.2:1 | 5.5:1 |
| `--accent` (links) | 4.6:1 | 5.6:1 |
| `--green` (state) | 5.9:1 | 4.8:1 |
| `--amber` (state) | 6.8:1 | 5.3:1 |
| `--red` (state) | 4.8:1 | 5.1:1 |
| `--on-accent` on `--accent-strong` (primary button label) | 4.95:1 | 6.3:1 |

### The `--accent-strong` token (M15.7)

Primary buttons fill with the accent and paint a white label. White on the light
link/focus accent (`--accent` `#4f8cff`) is only **3.2:1** in the dark theme —
below AA for a normal-size label. Darkening `--accent` globally would drop
link-on-dark-background contrast, so M15.7 splits the two roles:

- `--accent` stays light — links, focus rings, hover borders on dark surfaces.
- `--accent-strong` (`#356bd8` dark / the light-theme accent) fills primary
  buttons, where white text now clears **4.95:1** (dark) and **6.3:1** (light).

## Remediations shipped in M15.7

- **Primary button contrast** — new `--accent-strong` fill token (above).
- **Mobile drawer is a real dialog** — opening it moves focus inside, `Tab`/`Shift+Tab`
  are trapped, `Esc` closes it, and focus is restored to the hamburger trigger
  (`AppShell.tsx`).
- **Row overflow menu** — arrow-key roving (`Up`/`Down` wrap, `Home`/`End`) added to
  the existing `Esc`-closes / focus-restore behaviour; all triggers/items are
  explicit `type="button"` (`RowActionsMenu.tsx`).
- **Login error** — the sign-in failure message dropped a raw inline `crimson`
  color for the token-based `.err` style and gained `role="alert"` so it is
  announced (`login/page.tsx`).

## Existing a11y affordances (pre-M15.7, verified)

`.sr-only` captions, `:focus-visible` outlines, `prefers-reduced-motion` guards,
`aria-current="page"` navigation, `tabular-nums`, coarse-pointer target growth, a
roving-tabindex radiogroup helper (`app/lib/roving.ts`), and charts that carry
their meaning as text (`aria-label`/legends), never by color alone.

## Known limitations

- **Contrast is not measured by axe** under jsdom — it is proven by the token-pair
  math instead (see the note above). The two are complementary.
- **Provider severity chips** on the Costs page (anomalies/forecast confidence) use
  inline, provider-driven colors with white text; these are non-token, data-driven
  badges and are excluded from the token-pair audit. They are sized as small
  uppercase labels and are candidates to move onto semantic tokens in a later pass.
- **Decorative borders** (`--border` between panels/cells) are visual separators,
  not the sole means of identifying a control — surfaces also differ by fill — so
  they are treated as decorative under §1.4.11 rather than 3:1 UI boundaries.

## Running the checks

```bash
cd frontend
npm run test:cov     # includes the axe suites + the token-pair contrast audit
npm run build        # type-checks the a11y test tooling too
```
