# Design

## Goals

Turn raw Azure cost + telemetry into (1) clear spend visualizations by resource,
resource type and region, and (2) prioritized, explainable right-sizing /
shutdown recommendations, with an optional **guarded** path to execute them —
all pluggable on the AI provider and surfaced on Grafana.

## Data flow (one "run")

`collect` (inventory + cost [+ metrics + advisor]) → `analyze` (rollups + FinOps
rules) → `recommend` (AI reconciliation + executive summary) → `store` (Postgres),
orchestrated by `orchestrator.run_pipeline()` and driven by the Typer CLI or the
APScheduler loop. Each run writes a `runs` audit row and is fully idempotent
(all fact writes are `INSERT … ON CONFLICT DO UPDATE`, deduped within the batch).

## Two-credential model (least privilege)

- **Read SP** (collection): Reader + Cost Management Reader + Monitoring Reader
  (+ Log Analytics Reader for memory). Built by `auth.read_credential()`.
- **Write SP** (remediation): a separate custom role limited to compute/network
  write on the allowed resource groups. Built by `auth.write_credential()`.

`DefaultAzureCredential` falls back to Managed Identity / `az` CLI when SP env
vars are absent, so the same code runs locally, in containers, and in Azure.

## Storage model (Postgres / TimescaleDB)

`resource_id` is the join key everywhere. Fact tables use natural composite keys
so they can become TimescaleDB hypertables (partition column must be in every
unique index); on plain Postgres they are ordinary tables. `init_db()` promotes
them best-effort and (re)creates the Grafana views — each optional step in its
own transaction so a missing extension degrades gracefully.

- `resources` (dimension) · `cost_snapshots` (fact, daily, hypertable on
  `usage_date`) · `utilization_samples` (fact, hypertable on `ts`) ·
  `utilization_rollups` · `recommendations` · `remediation_actions` (audit) ·
  `advisor_recommendations` · `ai_summaries` · `runs`.
- Grafana views: `v_cost_by_resource`, `v_cost_by_type`, `v_cost_by_region`,
  `v_latest_recommendations`, `v_savings_by_category`.

## Grafana: two complementary datasources

- **Postgres** — the curated, historical, AI-enriched cost/recommendation layer
  (cost by type/region/resource, daily trend, recommendations, savings). This is
  the path that makes Cost Management data + AI output visible, since Grafana has
  no native Cost Management support.
- **Azure Monitor (native)** — live, high-resolution raw metrics + Log Analytics
  drill-down for a selected resource. Data-links on `resource_id` let a user jump
  from a cost/recommendation row to that resource's live metrics.

## Cost collection notes

The Cost Management Query API caps groupings at 2 dimensions, so the live path
groups by `ResourceId` + `ServiceName` and the orchestrator enriches
resource_type/location from the inventory (joined on lower-cased resource_id).
Default metric is **Amortized** for right-sizing (reservations / savings plans
distort Actual for a single resource). Cost data lags ~8–24h and is non-final
until invoice — treated as estimates. `nextLink` pagination and 429/5xx backoff
(`resilience.with_retry`, honouring `Retry-After`/`x-ms-ratelimit-*`).

## FinOps heuristics (Phase 2)

Gate on `data_completeness ≥ 0.8`. Merge/dedupe with Azure Advisor; AI reconciles.
- **Shutdown/idle VM (deallocate):** cpu_p95 < 3% and cpu_max < 5% and low net/IO
  while running. Savings = compute only (disks keep billing).
- **Downsize VM:** cpu_p95 < 40% (and mem_p95 < 50% when available, else CPU-only
  at lower confidence). Savings = price(current) − price(target) via the Azure
  Retail Prices API.
- **Idle/orphaned:** unattached disk, unassociated public IP, empty App Service
  plan → delete. All figures are estimates.

## AI layer (Phase 3)

Provider abstraction (`ai/base.AIProvider`) with Anthropic (`claude-opus-4-8`,
adaptive thinking, strict-JSON + tolerant parse) and an OpenAI-compatible
implementation (local models via `AI_BASE_URL`), chosen by config. Input is
**aggregated** (rollups + cost + candidate flags + advisor signal), never raw
samples; large inventories are capped to top-N by cost and map-reduced; resource
names/tags are sanitized (prompt-injection surface); results cached per `run_id`.
Output is a pydantic-validated list of prioritized recommendations (action, risk,
confidence, est. savings, rationale, caveats) + an executive summary.

## Remediation (Phase 5, guarded)

Dry-run is default. Flow: recommendation `approved` (UI) → dry-run preview →
guardrails (`REMEDIATION_ENABLED`, allow-list RG, `finops:exclude` tag,
staleness/idempotency) → real action via the write SP → every attempt recorded in
`remediation_actions`. Actions: VM deallocate, VM resize, delete unattached disk,
delete idle public IP.

## Key risks

Cost API throttling/latency (handled by backoff + Amortized default); metric
retention ~93 days (PT1H aggregates); **memory needs Azure Monitor Agent or Log
Analytics** — downsize degrades to CPU-only with a caveat when absent; AI token
cost on large inventories (rollups + cap + map-reduce + cache); savings accuracy
(disks keep billing on shutdown; idle Standard IPs bill unattached — all
estimates); secrets via `.env`/`env_file`, Grafana Azure Monitor SP via
`secureJsonData`, never logged.

## Frontend design system (M15.1)

The Next.js UI's visual language is tokenized as a single source of truth:
`frontend/app/styles/tokens.css` (runtime CSS custom properties, imported first by
`globals.css`) mirrored by `frontend/app/lib/tokens.ts` (typed constants for
components/tests), with `tokens.test.ts` locking the two together and asserting
`globals.css` consumes tokens rather than raw hex/radii/shadows/durations. Tokens
cover colour (raw + semantic), a 10→28px type scale, the 4pt spacing scale,
radius, elevation/shadow, motion (duration + easing) and semantic z-index. M15.1
was a **1:1 lift** of pre-existing hard-coded values — zero visual change — laying
the foundation for brand, component primitives, and light/dark theming (M15.6).
Full reference: [docs/frontend-design-system.md](docs/frontend-design-system.md).

## Brand identity (M15.2)

CloudWarden's mark is a **cloud knocked out of a shield** ("Cloud" + "Warden"), paired
with a **"CloudWarden" wordmark**. Both are pure `currentColor` SVG wrapped in one
`<Brand>` component (`frontend/app/components/Brand.tsx`, geometry in `brandArt.ts`):
`variant` selects `mark` | `wordmark` | `lockup` (default, and the fallback for any
unknown variant). The lockup exposes a **single** accessible name "CloudWarden" — the
inner mark and wordmark are `aria-hidden` — so a collapsed rail (wordmark hidden by the
existing `.brand-name` rule) stays labelled by the mark alone, and `decorative` takes the
whole thing off the a11y tree. The mark is drawn on the 24px icon grid (favicon-ready,
M15.3); the wordmark is **Inter (OFL) flattened to outline paths** so it needs no installed
font and renders identically everywhere — no raster, no emoji, no `<text>`. Because
everything is `currentColor` it themes for free (M15.6): in-app the mark is tinted
`--accent` and the wordmark `--text-strong`. This replaced the `🛡️` emoji in the sidebar
and mobile bar. Full usage, clear space, misuse and voice: [docs/brand-guidelines.md](docs/brand-guidelines.md).

## Icons, manifest & social metadata (M15.3)

The M15.2 mark becomes the app's whole icon + share surface. From the same
shield/cloud geometry we ship an **SVG favicon** (`public/icon.svg`), a legacy
**`favicon.ico`** (16/32/48), an **`apple-icon.png`** (180) and PWA
**192 / 512 / maskable-512** PNGs — the maskable one carries extra safe-zone
padding so Android/desktop can round it without clipping. `app/manifest.ts`
emits a `standalone`, brand-coloured **web-app manifest** at
`/manifest.webmanifest`, and `app/opengraph-image.tsx` uses **`next/og`** to
render a 1200×630 social card (accent shield + wordmark on `--bg`) — drawn from
the *same* outline paths as `<Brand>`, so the card needs no font. Because
manifest/OG/`<head>` run where CSS custom properties can't resolve, the concrete
brand hexes (mirroring the M15.1 tokens) are centralised in `app/lib/brand.ts`;
the metadata + `viewport` (`themeColor`) live in `app/lib/siteMetadata.ts` so
they stay unit-testable. `metadataBase` reads `NEXT_PUBLIC_SITE_URL` and falls
back to localhost so relative OG/icon URLs always resolve. Regenerate the raster
icons with `frontend`'s `sharp` from the mark geometry (see the M15.3 section of
[docs/brand-guidelines.md](docs/brand-guidelines.md)).

## Icon system (M15.4)

The app's monochrome line icons were **inline SVG path literals duplicated across
components** (a `PATHS` record + private `Icon` in `Nav.tsx`, the refresh spinner in
`page.tsx`, the kebab in `RowActionsMenu.tsx`), so the shared style drifted and none
was tested. M15.4 extracts a single **`Icon` component + typed `ICONS` registry**
(`frontend/app/components/Icon.tsx`) as the source of truth: every glyph on the
`0 0 24 24` grid, a `1.75` `currentColor` stroke with round caps, `aria-hidden` by
default with an opt-in accessible `title` (`role="img"` + `<title>`), and
`size` / `strokeWidth` / `filled` knobs for the non-nav glyphs (the 15px/`1.9`
spinner, the solid-fill kebab). `Nav.tsx` (retaining its `MenuIcon` export for
`AppShell`), the Overview refresh control and the row-actions menu now consume it.
Icon bodies were lifted **verbatim**, so the rendered nav markup is byte-stable — a
visual no-op locked by a test that pins the full SVG attribute set. Built strict-TDD;
`Icon.tsx` sits on the coverage allowlist at 100%. Full reference:
[docs/frontend-icons.md](docs/frontend-icons.md).

## UI component primitives (M15.5)

The UI's building blocks — buttons, badges, cards, empty states, skeletons — were
**bare `globals.css` classes applied by hand across ~22 pages**, so variants
drifted, the loading/disabled/empty states were re-implemented per page, and none
was unit-tested in isolation. M15.5 introduces a small **typed, tested primitive
library** (`frontend/app/components/ui/`: `Button`, `Badge`, `Card`/`KpiCard`,
`EmptyState`, `Skeleton`, plus an `index.ts` barrel) that **wraps — never
restyles** — that CSS contract: each primitive emits the exact classes pages
already hand-wrote (`button.primary`/`.approve`/`.reject`, `.badge.<severity|
status>`, `.card`/`.value`/`.card-note`, `.panel-empty`, `.skeleton skeleton-*`),
so adoption is a visual no-op. What it consolidates is the *state*: button
`loading` (a spinner reusing the `cw-spin` keyframe) + `disabled`, badge
severity/status → class + text, the `KpiCard` unavailable em-dash (never a
fabricated `$0.00`), and the standard empty/skeleton shapes, all behind props.
Adopted as proof on the Recommendations page (Button + Badge) and the Cost
explorer (Skeleton); the rest of the app is drop-in follow-up. Built strict-TDD
(positive **and** negative cases — variant→class, disabled/loading blocks
`onClick`, unknown variant→base); all five primitives sit on the coverage
allowlist at 100%. Full reference:
[docs/frontend-components.md](docs/frontend-components.md).

## Light/dark theming (M15.6)

CloudWarden was **dark-only**. M15.6 adds a **light** theme and a persisted,
system-aware toggle without touching a single component: because every surface
reads the M15.1 semantic tokens (`var(--bg)`, `var(--text)`, …), the light theme
simply **re-declares those same token names** under two entry points in
`tokens.css` — `:root[data-theme="light"]` (explicit) and, for the `system`
default, `@media (prefers-color-scheme: light) :root[data-theme="system"]`
(OS-driven, zero JS). Dark remains the default `:root`. The light palette keeps
each hue's identity (blue accent, green/amber/red states) and is **WCAG-AA
verified** — every text/surface pair clears 4.5:1 (worst case `--green` on
`--panel2` at 4.8:1). The *preference* (`system | light | dark`) is what lives on
`<html data-theme>`; it is resolved, persisted (`localStorage["cw.theme"]`, the
same try/catch, hydrate-after-mount pattern as the sidebar collapse) and cycled by
[`app/lib/theme.ts`](frontend/app/lib/theme.ts) + a `ThemeToggle` mounted in the
sidebar foot. A tiny inline `<head>` script stamps `data-theme` **before first
paint** (so there is no flash of the wrong theme) and each theme sets
`color-scheme` so native controls and scrollbars match; `<html>` carries
`suppressHydrationWarning` for that one intended pre-paint mutation. Built
strict-TDD (`matchMedia` + `localStorage` mocked: default-system, persisted
overrides, apply/cycle/persist, live OS change, storage-throw → system fallback);
`theme.ts` and `ThemeToggle.tsx` sit on the coverage allowlist at 100%. Full
reference: the M15.6 section of
[docs/frontend-design-system.md](docs/frontend-design-system.md).
