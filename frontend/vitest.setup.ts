import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { toHaveNoViolations } from "jest-axe";
import { afterEach, expect } from "vitest";

// axe-core assertions (M15.7): `expect(await axe(container)).toHaveNoViolations()`.
expect.extend(toHaveNoViolations);

// Unmount React trees between tests so queries never see a previous render.
afterEach(() => cleanup());
