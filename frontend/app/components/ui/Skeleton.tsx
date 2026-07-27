import type { HTMLAttributes } from "react";

export type SkeletonVariant = "line" | "value" | "row";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** Shape token → `skeleton-<variant>` (line / value / row). */
  variant?: SkeletonVariant;
  /** Narrow a `line` (the globals.css `.short` modifier). */
  short?: boolean;
}

/**
 * Shimmering loading placeholder. Emits the canonical `skeleton skeleton-<variant>`
 * classes and is `aria-hidden` (decorative — the surrounding region owns the
 * loading semantics). Never paints a fabricated value while a fetch is in flight.
 */
export function Skeleton({ variant = "line", short = false, className, ...rest }: SkeletonProps) {
  const cls = ["skeleton", `skeleton-${variant}`, short && "short", className]
    .filter(Boolean)
    .join(" ");
  return <div className={cls} aria-hidden {...rest} />;
}
