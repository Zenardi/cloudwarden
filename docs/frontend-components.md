# CloudWarden UI component primitives (M15.5)

CloudWarden's UI "primitives" — **`Button`, `Badge`, `Card`/`KpiCard`,
`EmptyState`, `Skeleton`** — live in
[`frontend/app/components/ui/`](../frontend/app/components/ui) and are re-exported
from the [`index.ts`](../frontend/app/components/ui/index.ts) barrel:

```tsx
import { Badge, Button, Card, KpiCard, EmptyState, Skeleton } from "@/app/components/ui";
```

Before M15.5 these were **bare CSS classes applied by hand across ~22 pages**
(`button.primary`/`.approve`/`.reject`, `.badge.low|medium|high`, `.card`/`.kpi`,
`.panel-empty`, `.skeleton*`), so variants drifted, the loading/disabled/empty
states were re-implemented per page, and none of it was unit-tested in isolation.

## Principle: wrap, don't restyle

Each primitive **emits the exact classes already defined in
[`globals.css`](../frontend/app/globals.css)** — it adds no new visual styling.
The output is byte-for-byte the markup pages already hand-wrote, so adoption is a
visual no-op; the win is a typed, tested API and one place for each state. The
design tokens (M15.1) remain the single source of truth for the actual look.

## The primitives

### `Button`

Native `<button>` with the app's variants and the loading/disabled states.

```tsx
<Button variant="primary" onClick={save}>Save</Button>
<Button variant="approve" disabled={busy}>Approve</Button>
<Button variant="reject" onClick={reject}>Reject</Button>
<Button loading>Working…</Button>   {/* spinner + disabled + aria-busy */}
```

| Prop        | Type                                            | Default | Purpose                                                       |
| ----------- | ----------------------------------------------- | ------- | ------------------------------------------------------------- |
| `variant`   | `"primary" \| "approve" \| "reject" \| "ghost"` | `ghost` | Emits `button.<variant>`. `ghost` (and any unknown value) is the bare button base. |
| `loading`   | `boolean`                                       | `false` | Renders the shared refresh spinner, disables the button, sets `aria-busy`. |
| `disabled`  | `boolean`                                       | —       | Standard disabled; `loading` implies it.                      |
| …rest       | `ButtonHTMLAttributes`                          | —       | `onClick`, `type`, `title`, `className`, … forwarded.         |

The loading spinner reuses the `spin-ico` glyph + the `cw-spin` keyframe via one
additive rule (`button[data-busy="true"] .spin-ico`) that generalises the existing
`.btn-refresh` spinner — no plain button carries `[data-busy]`, so nothing else is
affected, and it is disabled under `prefers-reduced-motion`.

### `Badge`

Pill wrapping the `.badge` contract; `variant` is the modifier token and children
supply the accessible text.

```tsx
<Badge variant="high">high</Badge>        {/* severity: low | medium | high */}
<Badge variant="approved">approved</Badge> {/* status: approved | rejected | valid | invalid */}
<Badge variant={rec.risk}>{rec.risk}</Badge> {/* dynamic API string is fine */}
```

| Prop      | Type                              | Default | Purpose                                                          |
| --------- | --------------------------------- | ------- | ---------------------------------------------------------------- |
| `variant` | `BadgeVariant \| (string & {})`   | —       | `.badge <variant>`. Any string is accepted; **unknown tokens fall through to the base `.badge` styling**. |
| …rest     | `HTMLAttributes<HTMLSpanElement>` | —       | `title`, `className`, … forwarded.                               |

### `Card` and `KpiCard`

`Card` is the `.card` surface. `KpiCard` is the label / hero-value metric card
with the standard **unavailable (—)** state.

```tsx
<Card className="asset-facts">…</Card>

<KpiCard label="Spend (30d)" value="€1,283.69" note="amortized" />
<KpiCard label="Savings" value={savings} unavailable={savings == null} />
```

| `KpiCard` prop | Type      | Default | Purpose                                                            |
| -------------- | --------- | ------- | ------------------------------------------------------------------ |
| `label`        | `ReactNode` | —     | `.card .label` caption.                                            |
| `value`        | `ReactNode` | —     | `.card .value` hero figure (ignored when `unavailable`).           |
| `unavailable`  | `boolean` | `false` | Render a muted em-dash (—) — a metric that couldn't load never reads as a fabricated `$0.00` (`.value.unavailable`). |
| `note`         | `ReactNode` | —     | Optional `.card-note` caption below the value.                    |

### `EmptyState`

Standard "nothing here yet" panel wrapping `.panel-empty`, with title /
description / action slots.

```tsx
<EmptyState
  title="No recommendations"
  description="The latest run found none."
  action={<Button variant="primary" onClick={run}>Trigger a run</Button>}
/>
```

| Prop          | Type        | Purpose                                      |
| ------------- | ----------- | -------------------------------------------- |
| `title`       | `ReactNode` | Primary line (required).                      |
| `description` | `ReactNode` | Optional explanatory copy.                   |
| `action`      | `ReactNode` | Optional CTA (a `<Button/>` or link).        |

### `Skeleton`

Shimmering, `aria-hidden` loading placeholder. Emits the canonical
`skeleton skeleton-<variant>` classes (never paints a fabricated value while a
fetch is in flight).

```tsx
<Skeleton variant="value" />          {/* skeleton skeleton-value */}
<Skeleton variant="line" />
<Skeleton variant="line" short />     {/* skeleton skeleton-line short */}
<Skeleton variant="row" />            {/* skeleton skeleton-row */}
```

| Prop      | Type                            | Default | Purpose                                    |
| --------- | ------------------------------- | ------- | ------------------------------------------ |
| `variant` | `"line" \| "value" \| "row"`    | `line`  | Shape → `skeleton-<variant>`.              |
| `short`   | `boolean`                       | `false` | Narrow a `line` (the `.short` modifier).   |
| …rest     | `HTMLAttributes<HTMLDivElement>`| —       | `className`, … forwarded; `aria-hidden` set. |

## Adoption

Adopted as proof-of-ergonomics on two representative pages; the remaining ~20 are
intentionally left for incremental follow-up (the primitives are drop-in):

- **`app/recommendations/page.tsx`** — the Approve / Reject / Remediate `<button>`s
  → `<Button variant="…">`; the risk & status `<span className={`badge …`}>` →
  `<Badge variant={…}>`. Rendered markup is unchanged.
- **`app/costs/page.tsx`** — the four loading `<div className="skeleton-row" />`
  → `<Skeleton variant="row" />`. This also **fixes a latent drift**: those bare
  rows were missing the base `.skeleton` class, so they never shimmered; the
  primitive emits the canonical `skeleton skeleton-row` (identical to the Overview
  page), so the transient loading placeholder now animates consistently app-wide.
  The loaded page is pixel-identical.

## Testing

Every primitive has a colocated `*.test.tsx` (Testing Library + jsdom) covering
positive **and** negative cases — variant→class, `disabled`/`loading` block
`onClick`, `loading` shows the spinner + `aria-busy`, severity/status→class+text,
`EmptyState` title/description/action, `Skeleton` `aria-hidden`, and unknown
variant→base fallback. All five files sit on the `vitest.config.ts` coverage
allowlist at 100 %.

## Adding a primitive / variant

1. Add (or reuse) the class in `globals.css` — the primitive only *emits* it.
2. Extend the component's variant map / props; keep the class output verbatim.
3. Add positive + negative tests, add the file to the coverage allowlist, and
   export it from `index.ts`.
