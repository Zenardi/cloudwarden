# Brand voice & microcopy (M15.8)

CloudWarden is a governance tool for cloud cost, security, and compliance. The
voice is the same one you'd want from a senior colleague who owns the cloud
bill: **calm, precise, and useful**. This page is the source of truth for how
the product *sounds*; the strings that implement it live in
[`frontend/app/lib/copy.ts`](../frontend/app/lib/copy.ts) and are kept honest by
`copy.test.ts`.

## Principles

1. **Human, not machine.** Never show a raw exception or status code to a user.
   State what happened in plain language and what they can do next.
   *"We couldn't start sign-in. Check your connection and try again."* —
   never *"Failed to fetch"* or a stack trace.
2. **Actionable.** Every error and empty state points at the next step. An empty
   panel says *why* it's empty and *how* it fills — e.g. "No summary yet. Trigger
   a run from the Runs page to generate one."
3. **Confident, not chatty.** Say it once. No exclamation marks, no filler
   ("Oops!", "Please note that…"), no apologies for normal states.
4. **Consistent terminology.** The same concept uses the same word everywhere
   (see the glossary). Casing is sentence case for prose and Title Case only for
   proper product nouns.
5. **Respect the reader's data.** Numbers are formatted consistently (currency
   via `money()`, shares via `formatPct()`); we never dump a float.

## Terminology glossary

| Use | Not | Note |
|-----|-----|------|
| **Sign in** / **Sign out** | log in, login, log out, logout | The one enforced by a test. |
| **resource** | asset (in UI prose) | "asset" is the DB layer; the UI says resource. |
| **subscription** | account (for Azure scope) | Matches the Azure noun the data uses. |
| **policy** | rule / check | A Cloud Custodian policy. |
| **recommendation** | suggestion / tip | A savings or posture recommendation. |
| **run** | scan / job | An orchestrated collection + evaluation. |
| **provider** | cloud / vendor | Azure, AWS, GCP as a filter dimension. |

## Voice in each UI state

| State | Do | Example |
|-------|----|---------|
| **Empty** | Say why it's empty + the next step. | "No cost data yet." |
| **Loading** | Reserve the layout (skeletons), no spinner-only screens. | (visual — see `.skeleton`) |
| **Error** | Human summary + retry affordance; keep any technical detail secondary. | "We couldn't start sign-in" + **Try again** |
| **CTA** | A verb the user recognizes. | "Sign in with SSO" |

## How the code enforces it

- **All user-facing strings** in touched components come from `COPY` (the typed
  microcopy tree) — no inline literals. Components import `COPY.login.heading`
  directly for compile-time safety.
- **`copy("a.b.c")`** is the defensive accessor for dynamic keys: it always
  returns a non-empty string (`COPY_FALLBACK`, `"—"`), so a bad key can never
  render `undefined`.
- **Tests** (`copy.test.ts`) assert there are no empty strings, that the "sign
  in" terminology rule holds, and that a missing key returns the safe fallback.
- **Errors are actionable** via the `.err.banner` pattern (a human message plus a
  `retry` button) — see the branded login screen (`app/login/page.tsx`).

## Data-viz consistency (M15.8)

Charts share one visual vocabulary so the same quantity always reads the same
way:

- **Color** comes from the categorical token palette (`--chart-1…6`,
  `--chart-other`) in `app/styles/tokens.css` — no hard-coded hex in a chart
  component. The hues theme with light/dark automatically.
- **Numbers** use the shared formatters: currency via `money()`
  (`app/lib/api.ts`) and share-of-total via `formatPct()` (`app/lib/format.ts`),
  which floors a positive sub-1% slice to `<1%` rather than rounding it to `0%`.
