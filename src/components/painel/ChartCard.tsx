import type { ReactNode } from "react";

export interface ChartCardProps {
  title: string;
  subtitle?: string | undefined;
  periodLabel?: string | undefined;
  sampleCount?: number | undefined;
  unit?: string | undefined;
  action?: ReactNode;
  footerNote?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}

export function ChartCard({
  title,
  subtitle,
  periodLabel,
  sampleCount,
  unit,
  action,
  footerNote,
  children,
  className,
}: ChartCardProps) {
  const hasMeta =
    Boolean(periodLabel) || sampleCount !== undefined || Boolean(unit);

  return (
    <article className={`ds-chart-card${className ? ` ${className}` : ""}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-foreground">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasMeta && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
              {periodLabel && (
                <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-muted-foreground">
                  {periodLabel}
                </span>
              )}
              {unit && (
                <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-muted-foreground">
                  {unit}
                </span>
              )}
              {sampleCount !== undefined && (
                <span className="rounded-md bg-primary/15 px-2 py-0.5 font-semibold text-primary-soft">
                  n = {sampleCount.toLocaleString("pt-BR")}
                </span>
              )}
            </div>
          )}
          {action}
        </div>
      </header>

      <div className="ds-chart-body">{children}</div>

      {footerNote && (
        <footer className="mt-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          {footerNote}
        </footer>
      )}
    </article>
  );
}
