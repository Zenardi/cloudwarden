import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SubscriptionScopeProvider, useSubscriptionScope } from "./subscriptionScope";

const mockGet = vi.fn();
vi.mock("./api", () => ({
  apiGet: (path: string) => mockGet(path),
}));

/** In-memory `Storage` — this jsdom build ships no working `localStorage`, so every
 *  test that persists a selection installs one. `throwOn` forces the given method to
 *  throw, exercising the private-mode / blocked-storage fallback. */
function memoryStorage(throwOn?: "getItem" | "setItem") {
  const store = new Map<string, string>();
  const boom = () => {
    throw new Error("storage blocked");
  };
  return {
    getItem: vi.fn((k: string) => (throwOn === "getItem" ? boom() : (store.get(k) ?? null))),
    setItem: vi.fn((k: string, v: string) => {
      if (throwOn === "setItem") boom();
      store.set(k, String(v));
    }),
    removeItem: vi.fn((k: string) => void store.delete(k)),
    clear: vi.fn(() => store.clear()),
  };
}

const SUBS = [
  {
    subscription_id: "sub-a",
    display_name: "Prod",
    provider: "azure",
    is_default: false,
    enabled: true,
    has_credentials: true,
  },
  {
    subscription_id: "sub-b",
    display_name: "Sandbox",
    provider: "aws",
    is_default: true,
    enabled: true,
    has_credentials: true,
  },
];

function wrapper({ children }: { children: ReactNode }) {
  return <SubscriptionScopeProvider>{children}</SubscriptionScopeProvider>;
}

beforeEach(() => {
  mockGet.mockReset();
  vi.stubGlobal("localStorage", memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SubscriptionScopeProvider", () => {
  it("loads the account list and defaults to the is_default account", async () => {
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(mockGet).toHaveBeenCalledWith("/api/subscriptions");
    expect(result.current.subscriptions).toHaveLength(2);
    expect(result.current.subscription).toBe("sub-b"); // the is_default account
  });

  it("falls back to the aggregate scope when no account is marked default", async () => {
    mockGet.mockResolvedValue(SUBS.map((s) => ({ ...s, is_default: false })));
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.subscription).toBe("all");
  });

  it("honours a persisted selection over the default account", async () => {
    localStorage.setItem("cw.subscription", "sub-a");
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.subscription).toBe("sub-a");
  });

  it("updates the selection and persists it to cw.subscription", async () => {
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.setSubscription("sub-a"));

    expect(result.current.subscription).toBe("sub-a");
    expect(localStorage.getItem("cw.subscription")).toBe("sub-a");
  });

  it("coerces an empty selection back to the aggregate scope", async () => {
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.setSubscription(""));

    expect(result.current.subscription).toBe("all");
    expect(localStorage.getItem("cw.subscription")).toBe("all");
  });

  it("stays on the aggregate scope and empties the list when the fetch fails", async () => {
    mockGet.mockRejectedValue(new Error("network down"));
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.subscription).toBe("all");
    expect(result.current.subscriptions).toEqual([]);
  });

  it("tolerates unavailable localStorage on read (falls through to the default)", async () => {
    vi.stubGlobal("localStorage", memoryStorage("getItem"));
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.subscription).toBe("sub-b");
  });

  it("tolerates unavailable localStorage on write (keeps the selection in memory)", async () => {
    vi.stubGlobal("localStorage", memoryStorage("setItem"));
    mockGet.mockResolvedValue(SUBS);
    const { result } = renderHook(() => useSubscriptionScope(), { wrapper });
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.setSubscription("sub-a"));

    expect(result.current.subscription).toBe("sub-a");
  });

  it("degrades to the aggregate default when used outside the provider", () => {
    const { result } = renderHook(() => useSubscriptionScope());
    expect(result.current.subscription).toBe("all");
    expect(result.current.subscriptions).toEqual([]);
    expect(result.current.ready).toBe(false);
    // The no-op setter is safe to call without a provider.
    expect(() => result.current.setSubscription("sub-a")).not.toThrow();
  });
});
