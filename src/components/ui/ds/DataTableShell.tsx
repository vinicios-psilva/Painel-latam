import type { ReactNode } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { TableRowsSkeleton } from "@/components/ui/skeleton";
import { ActionButton } from "./ActionButton";
import { cn } from "@/lib/utils";

export interface DataTablePaginationProps {
  page: number;
  totalPages: number;
  rangeStart: number;
  rangeEnd: number;
  totalCount: number;
  filteredCount?: number | undefined;
  isFiltered?: boolean | undefined;
  loading?: boolean | undefined;
  onPageChange: (page: number) => void;
}

export interface DataTableShellProps {
  loading?: boolean | undefined;
  skeletonRows?: number | undefined;
  skeletonCols?: number | undefined;
  error?: string | null | undefined;
  onRetry?: (() => void) | undefined;
  empty?: boolean | undefined;
  emptyTitle?: string | undefined;
  emptyDescription?: string | undefined;
  emptyAction?: ReactNode;
  pagination?: DataTablePaginationProps | undefined;
  className?: string | undefined;
  children: ReactNode;
}

export function DataTableShell({
  loading = false,
  skeletonRows = 6,
  skeletonCols = 8,
  error,
  onRetry,
  empty = false,
  emptyTitle = "Nenhum registro encontrado",
  emptyDescription = "Ajuste os filtros ou a busca para visualizar os dados.",
  emptyAction,
  pagination,
  className,
  children,
}: DataTableShellProps) {
  return (
    <div className={cn("flex min-w-0 w-full max-w-full flex-col gap-3", className)}>
      <div className="ds-table-wrap">
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"
          >
            <AlertCircle className="h-6 w-6 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Falha ao carregar os dados
              </p>
              <p className="max-w-md text-xs text-muted-foreground">{error}</p>
            </div>
            {onRetry && (
              <ActionButton
                variant="secondary"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onRetry}
              >
                Tentar novamente
              </ActionButton>
            )}
          </div>
        ) : loading ? (
          <TableRowsSkeleton rows={skeletonRows} cols={skeletonCols} />
        ) : empty ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
              <p className="max-w-md text-xs text-muted-foreground">{emptyDescription}</p>
            </div>
            {emptyAction}
          </div>
        ) : (
          children
        )}
      </div>

      {pagination && !error && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="text-foreground">
              {pagination.isFiltered
                ? (pagination.filteredCount ?? 0).toLocaleString("pt-BR")
                : pagination.rangeStart.toLocaleString("pt-BR")}
            </strong>
            {!pagination.isFiltered && (
              <>
                –
                <strong className="text-foreground">
                  {pagination.rangeEnd.toLocaleString("pt-BR")}
                </strong>{" "}
                de{" "}
                <strong className="text-foreground">
                  {pagination.totalCount.toLocaleString("pt-BR")}
                </strong>{" "}
                registros
              </>
            )}
          </span>
          <div className="flex items-center gap-2">
            <ActionButton
              variant="ghost"
              disabled={
                Boolean(pagination.loading) ||
                pagination.page <= 1 ||
                Boolean(pagination.isFiltered)
              }
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              className="min-h-9! px-3! py-1.5! text-xs!"
            >
              Anterior
            </ActionButton>
            <span className="px-2 font-mono text-foreground tabular-nums">
              Página {pagination.page} de {pagination.totalPages}
            </span>
            <ActionButton
              variant="ghost"
              disabled={
                Boolean(pagination.loading) ||
                pagination.page >= pagination.totalPages ||
                Boolean(pagination.isFiltered)
              }
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              className="min-h-9! px-3! py-1.5! text-xs!"
            >
              Próxima
            </ActionButton>
          </div>
        </div>
      )}
    </div>
  );
}