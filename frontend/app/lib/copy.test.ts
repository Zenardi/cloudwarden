import { describe, expect, it } from "vitest";

import { COPY, COPY_FALLBACK, copy } from "./copy";

/** Recursively collect every leaf value in the copy tree with its dotted path. */
function leaves(node: unknown, path: string[] = []): Array<{ path: string; value: unknown }> {
  if (node !== null && typeof node === "object") {
    return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) =>
      leaves(v, [...path, k]),
    );
  }
  return [{ path: path.join("."), value: node }];
}

describe("copy module", () => {
  it("test_copy_module_exposes_no_empty_strings", () => {
    const all = leaves(COPY);
    expect(all.length).toBeGreaterThan(0);
    for (const { path, value } of all) {
      expect(typeof value, `${path} must be a string`).toBe("string");
      expect((value as string).trim().length, `${path} must be non-empty`).toBeGreaterThan(0);
    }
  });

  it("test_terminology_uses_sign_in_not_log_in", () => {
    const strings = leaves(COPY).map((l) => String(l.value));
    // "log in" / "login" / "log out" / "logout" are all off-brand — we say "sign in".
    const banned = /\blog\s?(in|out)\b/i;
    for (const s of strings) {
      expect(banned.test(s), `"${s}" must not use log in/out terminology`).toBe(false);
    }
    // …and the approved term is actually present.
    expect(strings.some((s) => /\bsign in\b/i.test(s))).toBe(true);
  });

  it("test_missing_copy_key_returns_safe_fallback", () => {
    const missing = copy("does.not.exist");
    expect(missing).toBe(COPY_FALLBACK);
    expect(missing.length).toBeGreaterThan(0);
    expect(missing).not.toContain("undefined");

    // A caller may supply its own fallback.
    expect(copy("does.not.exist", "Custom")).toBe("Custom");

    // A key that resolves to a branch (not a leaf string) is also "missing".
    expect(copy("login")).toBe(COPY_FALLBACK);

    // A known key resolves to its string.
    expect(copy("login.cta")).toBe(COPY.login.cta);
  });
});
