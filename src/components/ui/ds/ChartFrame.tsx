import type { ReactNode } from "react";
import { AlertCircle, BarChart3, RefreshCw } from "lucide-react";
import { ActionButton } from "./ActionButton";
import { cn } from "@/lib/utils";

export interface ChartFrameProps {
  title: string;
  subtitle?: string | undefined;
  periodLabel?: string | undefined;
  sampleCount?: number | undefined;
  unit?: string | undefined;
  action?: ReactNode;
  legend?: ReactNode;
  footerNote?: ReactNode;
  loading?: boolean | undefined;
  empty?: boolean | undefined;
  emptyMessage?: string | undefined;
  error?: string | null | undefined;
  onRetry?: (() => void) | undefined;
  children?: ReactNode;
  className?: string | undefined;
}

export function ChartFrame({
  title,
  subtitle,
  periodLabel,
  sampleCount,
  unit,
  action,
  legend,
  footerNote,
  loading = false,
  empty = false,
  emptyMessage = "Sem dados para exibir no período selecionado.",
  error,
  onRetry,
  children,
  className,
}: ChartFrameProps) {
  const hasMeta = Boolean(periodLabel) || sampleCount !== undefined || Boolean(unit);

  return (
    <article className={cn("ds-chart-card", className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-foreground">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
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

      {legend && (
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {legend}
        </div>
      )}

      <div className="ds-chart-body">
        {error ? (
          <div
            role="alert"
            className="flex h-64 flex-col items-center justify-center gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 text-center"
          >
            <AlertCircle className="h-5 w-5 text-destructive" aria-hidden="true" />
            <p className="text-xs text-foreground">{error}</p>
            {onRetry && (
              <ActionButton
                variant="ghost"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onRetry}
              >
                Tentar novamente
              </ActionButton>
            )}
          </div>
        ) : loading ? (
          <div
            aria-busy="true"
            aria-label="Carregando gráfico"
            className="skeleton-shimmer h-64 w-full rounded-lg"
          />
        ) : empty ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/70 px-4 text-center text-xs text-muted-foreground">
            <BarChart3 className="h-5 w-5 opacity-70" aria-hidden="true" />
            <p>{emptyMessage}</p>
          </div>
        ) : (
          children
        )}
      </div>

      {footerNote && (
        <footer className="mt-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          {footerNote}
        </footer>
      )}
    </article>
  );
}
