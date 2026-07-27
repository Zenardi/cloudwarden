import { RANGE_OPTIONS, type RangeDays } from "../components/RangeControl";
import { PROVIDER_SCOPES, type ProviderScope } from "../components/ScopeControls";

// The canonical defaults the Overview opens on; also the values omitted from the
// URL so the unfiltered view keeps a clean, shareable `/` (no query string).
export const DEFAULT_DAYS: RangeDays = 30;
export const DEFAULT_PROVIDER: ProviderScope = "all";
// The global per-account scope (M16). "all" is the aggregate view (every account),
// so it's the omitted-from-URL default; any other value is a `subscription_id`.
export const DEFAULT_SUBSCRIPTION = "all";

export interface Scope {
  days: RangeDays;
  provider: ProviderScope;
  subscription: string;
}

/**
 * Parse the app scope (date range + cloud + account) from a URL query string.
 * `days`/`provider` fall back to their default when missing or outside the allowed
 * sets, so a hand-edited or stale link can never put the page into an invalid state.
 * `subscription` is a free-form `subscription_id` (validated against the live account
 * list by the scope context, not here); an empty value means the "all accounts" scope.
 */
export function parseScope(search: string): Scope {
  const q = new URLSearchParams(search);
  const d = Number(q.get("days"));
  const days = (RANGE_OPTIONS as readonly number[]).includes(d) ? (d as RangeDays) : DEFAULT_DAYS;
  const p = q.get("provider");
  const provider =
    p && (PROVIDER_SCOPES as readonly string[]).includes(p) ? (p as ProviderScope) : DEFAULT_PROVIDER;
  const sub = q.get("subscription");
  const subscription = sub && sub.trim() ? sub.trim() : DEFAULT_SUBSCRIPTION;
  return { days, provider, subscription };
}

/**
 * Serialize the scope to a shareable query string ("?days=90&provider=aws&
 * subscription=sub-1"), or "" when everything is default so the canonical view
 * stays a clean `/`. `parseScope` round-trips its output. `days`/`provider` come
 * from fixed enums; `subscription` is percent-encoded by URLSearchParams.
 */
export function scopeToQuery(
  days: RangeDays,
  provider: ProviderScope,
  subscription: string = DEFAULT_SUBSCRIPTION,
): string {
  const q = new URLSearchParams();
  if (days !== DEFAULT_DAYS) q.set("days", String(days));
  if (provider !== DEFAULT_PROVIDER) q.set("provider", provider);
  if (subscription && subscription !== DEFAULT_SUBSCRIPTION) q.set("subscription", subscription);
  const s = q.toString();
  return s ? `?${s}` : "";
}
