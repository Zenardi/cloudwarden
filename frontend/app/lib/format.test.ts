import { describe, expect, it } from "vitest";

import { formatPct, prettyType, resourceTypeFromId } from "./format";

describe("format", () => {
  it("prettyType maps known types, is case-insensitive, and humanizes the rest", () => {
    expect(prettyType("microsoft.compute/virtualmachines")).toBe("Virtual machines");
    expect(prettyType("Microsoft.Compute/Disks")).toBe("Managed disks");
    expect(prettyType("acme.foo/wombats")).toBe("Wombats");
    expect(prettyType("singleton")).toBe("Singleton");
    expect(prettyType(null)).toBe("Other");
    expect(prettyType(undefined)).toBe("Other");
    expect(prettyType("")).toBe("Other");
  });

  it("resourceTypeFromId reads the provider/type segment", () => {
    expect(
      resourceTypeFromId("/subscriptions/x/providers/Microsoft.Compute/virtualMachines/vm1"),
    ).toBe("Virtual machines");
    expect(resourceTypeFromId(null)).toBe("Other");
    expect(resourceTypeFromId(undefined)).toBe("Other");
    expect(resourceTypeFromId("/no/provider/segment/here")).toBe("Other");
    // "providers" present but not enough trailing segments to name a type.
    expect(resourceTypeFromId("/subscriptions/x/providers/Microsoft.Compute")).toBe("Other");
  });

  it("formatPct floors a sub-1% share to <1% and rounds the rest", () => {
    expect(formatPct(0)).toBe("0%");
    expect(formatPct(-0.5)).toBe("0%");
    expect(formatPct(Number.NaN)).toBe("0%");
    expect(formatPct(0.004)).toBe("<1%");
    expect(formatPct(0.008)).toBe("<1%");
    expect(formatPct(0.5)).toBe("50%");
    expect(formatPct(0.426)).toBe("43%");
    expect(formatPct(1)).toBe("100%");
  });
});
