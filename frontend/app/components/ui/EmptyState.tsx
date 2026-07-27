import type { HTMLAttributes, ReactNode } from "react";

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary line (e.g. "No recommendations"). */
  title: ReactNode;
  /** Optional explanatory copy below the title. */
  description?: ReactNode;
  /** Optional call-to-action (e.g. a <Button/> or link). */
  action?: ReactNode;
}

/**
 * Standard empty-state panel wrapping the `.panel-empty` class. Consolidates the
 * per-page "nothing here yet" copy into title / description / action slots.
 */
export function EmptyState({ title, description, action, className, ...rest }: EmptyStateProps) {
  const cls = ["panel-empty", className].filter(Boolean).join(" ");
  return (
    <div className={cls} {...rest}>
      <div>{title}</div>
      {description != null && <div>{description}</div>}
      {action != null && <div>{action}</div>}
    </div>
  );
}
