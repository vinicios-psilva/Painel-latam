import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SurfaceCardVariant = "default" | "kpi" | "alert" | "interactive";

export interface SurfaceCardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  variant?: SurfaceCardVariant | undefined;
  title?: ReactNode;
  subtitle?: ReactNode;
  freshness?: string | undefined;
  periodLabel?: string | undefined;
  action?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<SurfaceCardVariant, string> = {
  default: "ds-card",
  kpi: "ds-card ds-card--kpi",
  alert: "ds-card ds-card--alert",
  interactive: "ds-card ds-card--interactive",
};

export function SurfaceCard({
  variant = "default",
  title,
  subtitle,
  freshness,
  periodLabel,
  action,
  className,
  children,
  ...rest
}: SurfaceCardProps) {
  const hasHeader =
    Boolean(title) ||
    Boolean(subtitle) ||
    Boolean(freshness) ||
    Boolean(periodLabel) ||
    Boolean(action);

  return (
    <article className={cn(VARIANT_CLASSES[variant], className)} {...rest}>
      {hasHeader && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-2.5">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-bold tracking-tight text-foreground">{title}</h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {periodLabel && (
              <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums">
                {periodLabel}
              </span>
            )}
            {freshness && (
              <span className="rounded-md bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground tabular-nums">
                {freshness}
              </span>
            )}
            {action}
          </div>
        </header>
      )}
      {children}
    </article>
  );
}
