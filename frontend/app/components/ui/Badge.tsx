import type { HTMLAttributes } from "react";

export type BadgeSeverity = "low" | "medium" | "high";
export type BadgeStatus = "approved" | "rejected" | "valid" | "invalid";
/** Known badge tokens (for editor autocomplete). Any other string is accepted
 *  and passed straight through to the base `.badge` styling. */
export type BadgeVariant = BadgeSeverity | BadgeStatus | "default";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Maps to the `.badge <variant>` modifier class (severity, status, env-*, …).
   *  Accepts any string so dynamic API values (`rec.risk`/`rec.status`) fit. */
  variant?: BadgeVariant | (string & {});
}

/**
 * Pill/badge wrapping the `.badge` CSS contract. `variant` is the modifier token
 * (severity `low|medium|high`, status `approved|rejected|valid|invalid`, …);
 * children supply the accessible text. Unknown tokens fall through to the base
 * `.badge` styling — visually identical to the hand-written `<span className>`.
 */
export function Badge({ variant, className, children, ...rest }: BadgeProps) {
  const cls = ["badge", variant, className].filter(Boolean).join(" ");
  return (
    <span className={cls} {...rest}>
      {children}
    </span>
  );
}
