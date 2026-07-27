// Teach Vitest's `expect(...)` about the jest-axe matcher registered in
// vitest.setup.ts, so `.toHaveNoViolations()` type-checks under `next build`
// (which type-checks the test files too). `export {}` keeps this a module so the
// `declare module "vitest"` block augments — rather than replaces — Vitest's types.
export {};

declare module "vitest" {
  interface Assertion<T = unknown> {
    toHaveNoViolations(): T;
  }
  interface AsymmetricMatchersContaining {
    toHaveNoViolations(): void;
  }
}
