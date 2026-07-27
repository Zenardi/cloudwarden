"use client";

import type { Subscription } from "../lib/api";
import { DEFAULT_SUBSCRIPTION } from "../lib/scope";
import { useSubscriptionScope } from "../lib/subscriptionScope";

// Friendly cloud names for the <optgroup>s; an unmapped provider shows its raw key.
const PROVIDER_LABELS: Record<string, string> = { azure: "Azure", aws: "AWS", gcp: "GCP" };

/** Order-preserving group of accounts by cloud, so the picker's <optgroup>s read
 *  "Azure → …, AWS → …" in the order the API returned them. */
function groupByProvider(subscriptions: Subscription[]): [string, Subscription[]][] {
  const groups = new Map<string, Subscription[]>();
  for (const s of subscriptions) {
    const key = s.provider || "other";
    const arr = groups.get(key) ?? [];
    arr.push(s);
    groups.set(key, arr);
  }
  return Array.from(groups.entries());
}

/**
 * Global account selector for the sidebar (M16). Lists every configured
 * subscription/account grouped by cloud, plus an explicit "All accounts" aggregate
 * option, and writes the choice into the shared scope context — re-scoping cost,
 * posture, recommendations and the summary across every page. A native `<select>`
 * so it's keyboard-operable and screen-reader labelled out of the box (WCAG, M15.7).
 */
export default function SubscriptionPicker() {
  const { subscription, subscriptions, setSubscription, ready } = useSubscriptionScope();

  return (
    <div className="sidebar-scope">
      {/* Visual caption; the select carries its own accessible name via aria-label
          ("Account" is a substring of it, satisfying WCAG 2.5.3 label-in-name). */}
      <span className="control-label nav-label" aria-hidden="true">
        Account
      </span>
      <select
        className="scope-select"
        aria-label="Analysis account"
        value={subscription}
        disabled={!ready}
        onChange={(e) => setSubscription(e.target.value)}
      >
        <option value={DEFAULT_SUBSCRIPTION}>All accounts</option>
        {groupByProvider(subscriptions).map(([provider, subs]) => (
          <optgroup key={provider} label={PROVIDER_LABELS[provider] ?? provider}>
            {subs.map((s) => (
              <option key={s.subscription_id} value={s.subscription_id}>
                {s.display_name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
