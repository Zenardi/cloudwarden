import type { ButtonHTMLAttributes } from "react";

import Icon from "../Icon";

export type ButtonVariant = "primary" | "approve" | "reject" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual intent → the matching globals.css modifier class. "ghost" (the
   *  default) and any unknown value render the bare `<button>` base styling. */
  variant?: ButtonVariant;
  /** Show a spinner and disable the control while an action is in flight. */
  loading?: boolean;
}

// Named variants → their globals.css modifier class. "ghost" (and, via the
// `?? ""` below, any unknown value) fall through to the bare button base.
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "primary",
  approve: "approve",
  reject: "reject",
  ghost: "",
};

/**
 * Thin wrapper over the native `<button>` that encapsulates the app's button
 * variants (`button.primary` / `.approve` / `.reject`) and the loading/disabled
 * states. Emits the existing globals.css classes verbatim — no restyle.
 */
export function Button({
  variant = "ghost",
  loading = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  const variantClass = VARIANT_CLASS[variant] ?? "";
  const cls = [variantClass, className].filter(Boolean).join(" ") || undefined;
  return (
    <button
      className={cls}
      disabled={disabled || loading}
      data-busy={loading || undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Icon name="refresh" className="spin-ico" size={14} />}
      {children}
    </button>
  );
}
