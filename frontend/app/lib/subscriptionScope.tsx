"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiGet, type Subscription } from "./api";
import { DEFAULT_SUBSCRIPTION } from "./scope";

/**
 * Global per-account analysis scope (M16). One selection — a `subscription_id` or
 * "all" (the aggregate view) — shared by every page, so switching accounts in the
 * sidebar re-scopes cost, posture, recommendations and the summary everywhere at
 * once. The selection persists to `localStorage` (mirroring `cw.theme` /
 * `cw.sidebar.collapsed`) and, on the Overview, round-trips through the URL.
 */
const STORAGE_KEY = "cw.subscription";

interface SubscriptionScopeValue {
  /** The active account id, or "all" for the aggregate (every-account) view. */
  subscription: string;
  /** Every configured account (empty until the list loads, or if it fails). */
  subscriptions: Subscription[];
  /** True once the account list has settled (loaded or failed) — gates the picker. */
  ready: boolean;
  /** Select an account id, or "all"/"" for the aggregate view. Persists the choice. */
  setSubscription: (id: string) => void;
}

// A safe default so a page rendered outside the provider (e.g. in isolation tests)
// degrades to the aggregate "all-accounts" view rather than crashing — the real
// provider in AppShell overrides it for the running app.
const DEFAULT_VALUE: SubscriptionScopeValue = {
  subscription: DEFAULT_SUBSCRIPTION,
  subscriptions: [],
  ready: false,
  setSubscription: () => {},
};

const SubscriptionScopeContext = createContext<SubscriptionScopeValue>(DEFAULT_VALUE);

/** The persisted selection, or "" (unset) when absent/unavailable. "" is resolved to
 *  the default account once the list loads, so a first-ever visit isn't stuck blank. */
function readStored(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function SubscriptionScopeProvider({ children }: { children: ReactNode }) {
  // "" is the "unset" sentinel: once the account list loads we resolve it to the
  // is_default account (else "all"). An explicit id or "all" from storage is honoured.
  const [subscription, setSubscriptionState] = useState<string>(readStored);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [ready, setReady] = useState(false);

  const setSubscription = useCallback((id: string) => {
    const next = id || DEFAULT_SUBSCRIPTION;
    setSubscriptionState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable — keep the selection in memory only */
    }
  }, []);

  // Load the account list once. Resolve the default selection only when nothing was
  // persisted: the is_default account, else the aggregate "all". A failed fetch still
  // flips `ready` so the picker renders (offering just "All accounts").
  useEffect(() => {
    apiGet<Subscription[]>("/api/subscriptions")
      .then((list) => {
        setSubscriptions(list);
        setSubscriptionState((cur) => {
          if (cur) return cur; // an explicit selection always wins
          const def = list.find((s) => s.is_default);
          return def ? def.subscription_id : DEFAULT_SUBSCRIPTION;
        });
      })
      .catch(() => {
        /* leave the list empty; the aggregate view still works */
      })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo<SubscriptionScopeValue>(
    () => ({
      subscription: subscription || DEFAULT_SUBSCRIPTION,
      subscriptions,
      ready,
      setSubscription,
    }),
    [subscription, subscriptions, ready, setSubscription],
  );

  return (
    <SubscriptionScopeContext.Provider value={value}>{children}</SubscriptionScopeContext.Provider>
  );
}

export function useSubscriptionScope(): SubscriptionScopeValue {
  return useContext(SubscriptionScopeContext);
}
