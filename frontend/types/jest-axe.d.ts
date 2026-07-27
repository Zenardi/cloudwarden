// Ambient type shim for `jest-axe` (M15.7): the published package ships no
// `.d.ts`. This file must stay a NON-module (no top-level import/export) so the
// block is read as an ambient module declaration that supplies jest-axe's types.
// Inline `import("axe-core")` type queries don't turn the file into a module.
// (The Vitest matcher augmentation lives in vitest-matchers.d.ts, which must be a
// module — the two requirements are incompatible in one file.)
declare module "jest-axe" {
  /** Run axe against a rendered container; resolves with the full results. */
  export function axe(
    html: import("axe-core").ElementContext,
    options?: import("axe-core").RunOptions,
  ): Promise<import("axe-core").AxeResults>;

  /** Pre-bind axe options and return a reusable runner. */
  export function configureAxe(options?: import("axe-core").RunOptions): typeof axe;

  /** The matcher object passed to `expect.extend`. */
  export const toHaveNoViolations: {
    toHaveNoViolations(results: import("axe-core").AxeResults): {
      pass: boolean;
      message(): string;
    };
  };
}
