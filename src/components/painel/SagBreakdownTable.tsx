import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, MoreVertical } from "lucide-react";
import { StatusBadge } from "@/components/ui/ds";

export interface SagRow {
  sag: string;
  detratores: number;
  neutros: number;
  promotores: number;
  total: number;
  scoreNps: number;
}

const TECHNICAL_SAGS = new Set([
  "N/A",
  "OUTRO",
  "INVALIDO",
  "INVÁLIDO",
  "ERROR",
  "CHAT ERROR",
  "ERRO",
  "NÃO IDENTIFICADO",
  "NAO IDENTIFICADO",
  "NO INFORMADO",
  "DUMMY",
]);

function normalizeSagKey(value: string): string {
  return value.trim().toUpperCase();
}

export function isTechnicalSag(value: string): boolean {
  const key = normalizeSagKey(value);
  return TECHNICAL_SAGS.has(key) || key.startsWith("SIP:");
}

type SortKey = keyof SagRow;

export function SagBreakdownTable({
  rows,
  hideTechnical = false,
  onToggleHideTechnical,
  onRowClick,
  embedded = false,
}: {
  rows: SagRow[];
  hideTechnical?: boolean;
  onToggleHideTechnical?: ((next: boolean) => void) | undefined;
  onRowClick?: ((sag: string) => void) | undefined;
  embedded?: boolean | undefined;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("scoreNps");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const technicalCount = useMemo(
    () => rows.filter((r) => isTechnicalSag(r.sag)).length,
    [rows],
  );

  const visibleRows = useMemo(() => {
    const base = hideTechnical ? rows.filter((r) => !isTechnicalSag(r.sag)) : rows;

    return [...base].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "pt-BR")
          : Number(av) - Number(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, hideTechnical, sortKey, sortDir]);

  const totals = useMemo(() => {
    const acc = visibleRows.reduce(
      (sum, r) => ({
        detratores: sum.detratores + r.detratores,
        neutros: sum.neutros + r.neutros,
        promotores: sum.promotores + r.promotores,
        total: sum.total + r.total,
      }),
      { detratores: 0, neutros: 0, promotores: 0, total: 0 },
    );
    const scoreNps =
      acc.total > 0
        ? Math.round(((acc.promotores - acc.detratores) / acc.total) * 100)
        : 0;
    return { ...acc, scoreNps };
  }, [visibleRows]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "sag" ? "asc" : "desc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
    );
  };

  const fmt = (n: number) => n.toLocaleString("pt-BR");

  return (
    <section
      aria-labelledby="sag-table-title"
      className={embedded ? "min-w-0 w-full" : "mx-auto min-w-0 max-w-7xl px-4 py-4"}
    >
      <div className="ds-card min-w-0 overflow-hidden p-0!">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 id="sag-table-title" className="text-sm font-semibold text-foreground">
              Consolidado de NPS por SAG
            </h2>
            <p className="text-xs text-muted-foreground">
              Distribuição de respostas e score no recorte ativo
              {onRowClick ? " · Clique em uma linha para abrir opções de drill-down" : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onToggleHideTechnical && technicalCount > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={hideTechnical}
                  onChange={(e) => onToggleHideTechnical(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border bg-background focus:ring-2 focus:ring-ring"
                />
                <span>Ocultar técnicos ({technicalCount})</span>
              </label>
            )}
            <span className="text-xs text-muted-foreground tabular-nums">
              {visibleRows.length} categorias
            </span>
          </div>
        </div>

        <div className="ds-table-wrap rounded-none! border-0!">
          <table className="ds-table">
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("sag")}
                    className="ds-table-sort"
                  >
                    <span>SAG</span>
                    {renderSortIcon("sag")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("detratores")}
                    className="ds-table-sort ml-auto"
                  >
                    <span>Detratores</span>
                    {renderSortIcon("detratores")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("neutros")}
                    className="ds-table-sort ml-auto"
                  >
                    <span>Neutros</span>
                    {renderSortIcon("neutros")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("promotores")}
                    className="ds-table-sort ml-auto"
                  >
                    <span>Promotores</span>
                    {renderSortIcon("promotores")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("total")}
                    className="ds-table-sort ml-auto"
                  >
                    <span>Total</span>
                    {renderSortIcon("total")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("scoreNps")}
                    className="ds-table-sort ml-auto"
                  >
                    <span>Score NPS</span>
                    {renderSortIcon("scoreNps")}
                  </button>
                </th>
                <th className="ds-table-action-col" aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-xs text-muted-foreground">
                    Nenhum SAG disponível para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const isTechnical = isTechnicalSag(row.sag);
                  const interactive = Boolean(onRowClick);
                  return (
                    <tr
                      key={row.sag}
                      onClick={interactive ? () => onRowClick?.(row.sag) : undefined}
                      onKeyDown={
                        interactive
                          ? (e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onRowClick?.(row.sag);
                              }
                            }
                          : undefined
                      }
                      tabIndex={interactive ? 0 : undefined}
                      className={
                        interactive
                          ? "cursor-pointer focus:bg-muted/70 focus:outline-none"
                          : undefined
                      }
                    >
                      <td>
                        <div className="flex items-center gap-2">
                          <span>{row.sag}</span>
                          {isTechnical && <StatusBadge tone="warning" label="Técnico" />}
                        </div>
                      </td>
                      <td className="ds-num text-rose-300">{fmt(row.detratores)}</td>
                      <td className="ds-num text-muted-foreground">{fmt(row.neutros)}</td>
                      <td className="ds-num text-emerald-300">{fmt(row.promotores)}</td>
                      <td className="ds-num font-semibold text-foreground">{fmt(row.total)}</td>
                      <td className="ds-num">
                        <StatusBadge
                          tone={row.scoreNps < 0 ? "danger" : "success"}
                          label={`${row.scoreNps} pts`}
                        />
                      </td>
                      <td className="ds-table-action-col">
                        {interactive ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRowClick?.(row.sag);
                            }}
                            aria-label={`Ações para ${row.sag}`}
                            className="ds-table-action-btn"
                          >
                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr>
                <td>TOTAL GERAL</td>
                <td className="ds-num text-rose-300">{fmt(totals.detratores)}</td>
                <td className="ds-num text-muted-foreground">{fmt(totals.neutros)}</td>
                <td className="ds-num text-emerald-300">{fmt(totals.promotores)}</td>
                <td className="ds-num">{fmt(totals.total)}</td>
                <td className="ds-num">
                  <StatusBadge
                    tone={totals.scoreNps < 0 ? "danger" : "success"}
                    label={`${totals.scoreNps} pts`}
                  />
                </td>
                <td className="ds-table-action-col" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}