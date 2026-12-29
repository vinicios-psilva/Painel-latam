import { useMemo, useState } from "react";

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

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ▲" : " ▼") : "";

  const fmt = (n: number) => n.toLocaleString("pt-BR");

  return (
    <section
      aria-labelledby="sag-table-title"
      className={embedded ? "w-full" : "mx-auto max-w-7xl px-4 py-4"}
    >
      <div className="ds-card overflow-hidden p-0!">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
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
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    SAG{sortIndicator("sag")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("detratores")}
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Detratores{sortIndicator("detratores")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("neutros")}
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Neutros{sortIndicator("neutros")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("promotores")}
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Promotores{sortIndicator("promotores")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("total")}
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Total{sortIndicator("total")}
                  </button>
                </th>
                <th className="ds-num">
                  <button
                    type="button"
                    onClick={() => handleSort("scoreNps")}
                    className="cursor-pointer rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Score NPS{sortIndicator("scoreNps")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-muted-foreground">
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
                      <td className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{row.sag}</span>
                          {isTechnical && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">
                              Técnico
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="ds-num text-rose-300">{fmt(row.detratores)}</td>
                      <td className="ds-num text-muted-foreground">{fmt(row.neutros)}</td>
                      <td className="ds-num text-emerald-300">{fmt(row.promotores)}</td>
                      <td className="ds-num font-semibold text-foreground">{fmt(row.total)}</td>
                      <td className="ds-num font-semibold">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-black ${
                            row.scoreNps < 0
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {row.scoreNps} pts
                        </span>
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
                <td
                  className={`ds-num ${
                    totals.scoreNps < 0 ? "text-rose-400" : "text-emerald-400"
                  }`}
                >
                  {totals.scoreNps} pts
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}
