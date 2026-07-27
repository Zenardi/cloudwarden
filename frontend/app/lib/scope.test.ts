import { describe, expect, it } from "vitest";
import {
  DEFAULT_DAYS,
  DEFAULT_PROVIDER,
  DEFAULT_SUBSCRIPTION,
  parseScope,
  scopeToQuery,
} from "./scope";

const BASE = { days: DEFAULT_DAYS, provider: DEFAULT_PROVIDER, subscription: DEFAULT_SUBSCRIPTION };

describe("parseScope", () => {
  it("returns defaults for an empty query string", () => {
    expect(parseScope("")).toEqual(BASE);
  });

  it("reads a valid days + provider pair", () => {
    expect(parseScope("?days=90&provider=aws")).toEqual({ ...BASE, days: 90, provider: "aws" });
  });

  it("accepts each allowed range on its own", () => {
    expect(parseScope("?days=7").days).toBe(7);
    expect(parseScope("?days=30").days).toBe(30);
    expect(parseScope("?days=90").days).toBe(90);
  });

  it("falls back to the default range for an out-of-set or non-numeric days", () => {
    expect(parseScope("?days=15").days).toBe(DEFAULT_DAYS);
    expect(parseScope("?days=abc").days).toBe(DEFAULT_DAYS);
    expect(parseScope("?days=").days).toBe(DEFAULT_DAYS);
  });

  it("falls back to the default provider for an unknown cloud", () => {
    expect(parseScope("?provider=oracle").provider).toBe(DEFAULT_PROVIDER);
    expect(parseScope("?provider=").provider).toBe(DEFAULT_PROVIDER);
  });

  it("parses provider independently of days", () => {
    expect(parseScope("?provider=azure")).toEqual({ ...BASE, provider: "azure" });
  });

  it("reads a subscription id (any non-empty string is a valid account scope)", () => {
    expect(parseScope("?subscription=sub-123").subscription).toBe("sub-123");
  });

  it("trims whitespace and treats an empty subscription as the aggregate default", () => {
    expect(parseScope("?subscription=%20%20").subscription).toBe(DEFAULT_SUBSCRIPTION);
    expect(parseScope("?subscription=").subscription).toBe(DEFAULT_SUBSCRIPTION);
  });

  it("parses subscription alongside days + provider", () => {
    expect(parseScope("?days=7&provider=gcp&subscription=proj-9")).toEqual({
      days: 7,
      provider: "gcp",
      subscription: "proj-9",
    });
  });
});

describe("scopeToQuery", () => {
  it("emits an empty string for the default (canonical) view", () => {
    expect(scopeToQuery(DEFAULT_DAYS, DEFAULT_PROVIDER, DEFAULT_SUBSCRIPTION)).toBe("");
  });

  it("defaults subscription to the aggregate scope when the arg is omitted", () => {
    expect(scopeToQuery(DEFAULT_DAYS, DEFAULT_PROVIDER)).toBe("");
  });

  it("omits whichever value is default", () => {
    expect(scopeToQuery(90, "all")).toBe("?days=90");
    expect(scopeToQuery(30, "azure")).toBe("?provider=azure");
    expect(scopeToQuery(30, "all", "sub-1")).toBe("?subscription=sub-1");
  });

  it("emits all three when all are non-default", () => {
    expect(scopeToQuery(7, "gcp", "sub-42")).toBe("?days=7&provider=gcp&subscription=sub-42");
  });

  it("percent-encodes a subscription id with URL-unsafe characters", () => {
    expect(scopeToQuery(30, "all", "a b/c")).toBe("?subscription=a+b%2Fc");
  });
});

describe("round-trip", () => {
  it("parseScope reverses scopeToQuery for every combination", () => {
    for (const days of [7, 30, 90] as const) {
      for (const provider of ["all", "azure", "aws", "gcp"] as const) {
        for (const subscription of ["all", "sub-1", "acc-2"] as const) {
          expect(parseScope(scopeToQuery(days, provider, subscription))).toEqual({
            days,
            provider,
            subscription,
          });
        }
      }
    }
  });
});
