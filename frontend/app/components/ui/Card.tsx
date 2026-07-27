import type { HTMLAttributes, ReactNode } from "react";

export type CardProps = HTMLAttributes<HTMLDivElement>;

/** Panel surface — the `.card` container. Merges any caller className (e.g.
 *  `kpi`, `asset-facts`) so existing card variants keep working. */
export function Card({ className, children, ...rest }: CardProps) {
  const cls = ["card", className].filter(Boolean).join(" ");
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}

export interface KpiCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Small uppercase caption above the value (`.card .label`). */
  label: ReactNode;
  /** The hero figure (`.card .value`). Ignored when `unavailable`. */
  value: ReactNode;
  /** Render the "no data" em-dash (—) in muted type instead of `value`, so a
   *  metric that couldn't load never reads as a fabricated $0.00. */
  unavailable?: boolean;
  /** Optional caption below the value (`.card-note`, e.g. "last 30 days"). */
  note?: ReactNode;
}

/** Metric card: label + hero value (+ optional note), with the standard
 *  unavailable (—) state. Emits `.card`/`.label`/`.value`/`.card-note`. */
export function KpiCard({
  label,
  value,
  unavailable = false,
  note,
  className,
  ...rest
}: KpiCardProps) {
  const valueClass = ["value", unavailable && "unavailable"].filter(Boolean).join(" ");
  return (
    <Card className={className} {...rest}>
      <div className="label">{label}</div>
      <div className={valueClass}>{unavailable ? "—" : value}</div>
      {note != null && <div className="card-note">{note}</div>}
    </Card>
  );
}
