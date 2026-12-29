import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_FILTERS,
  useDashboardFilters,
  type DashboardFilters,
} from "@/hooks/useDashboardFilters";

interface ActiveChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function FilterBarAndDrawer() {
  const { filters, activeFilterCount, updateFilters, resetFilters } = useDashboardFilters();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<DashboardFilters>(filters);

  useEffect(() => {
    if (isDrawerOpen) {
      setDraft(filters);
    }
  }, [isDrawerOpen, filters]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    if (filters.from || filters.to) {
      chips.push({
        key: "range",
        label: `Período: ${filters.from || "início"} → ${filters.to || "fim"}`,
        onRemove: () => updateFilters({ from: "", to: "" }),
      });
    }

    if (filters.period !== DEFAULT_FILTERS.period) {
      chips.push({
        key: "period",
        label: `Granularidade: ${filters.period}`,
        onRemove: () => updateFilters({ period: DEFAULT_FILTERS.period }),
      });
    }

    if (filters.q.trim()) {
      chips.push({
        key: "q",
        label: `Agente/BP: ${filters.q.trim()}`,
        onRemove: () => updateFilters({ q: "" }),
      });
    }

    const arrayConfigs: Array<{
      key: keyof DashboardFilters;
      prefix: string;
      values: string[];
    }> = [
      { key: "sag", prefix: "SAG", values: filters.sag },
      { key: "supervisor", prefix: "Supervisor", values: filters.supervisor },
      { key: "bp", prefix: "BP", values: filters.bp },
      { key: "uf", prefix: "UF", values: filters.uf },
      { key: "site", prefix: "Site", values: filters.site },
      { key: "workMode", prefix: "Modelo", values: filters.workMode },
      { key: "channel", prefix: "Canal", values: filters.channel },
      { key: "turno", prefix: "Turno", values: filters.turno },
      { key: "contactChannel", prefix: "Contato", values: filters.contactChannel },
      { key: "type", prefix: "Tipo", values: filters.type },
      { key: "safra", prefix: "Safra", values: filters.safra },
      { key: "callState", prefix: "Última chamada", values: filters.callState },
    ];

    for (const cfg of arrayConfigs) {
      if (cfg.values.length > 0) {
        chips.push({
          key: String(cfg.key),
          label: `${cfg.prefix}: ${cfg.values.join(", ")}`,
          onRemove: () => updateFilters({ [cfg.key]: [] } as Partial<DashboardFilters>),
        });
      }
    }

    if (filters.hideInvalidData) {
      chips.push({
        key: "clean",
        label: "Sem inválidos/N/A",
        onRemove: () => updateFilters({ hideInvalidData: false }),
      });
    }

    return chips;
  }, [filters, updateFilters]);

  const handleApplyDraft = () => {
    updateFilters(draft);
    setIsDrawerOpen(false);
  };

  const toggleCsvDraft = (key: keyof DashboardFilters, value: string) => {
    setDraft((prev) => {
      const current = (prev[key] as string[]) ?? [];
      const exists = current.includes(value);
      const next = exists ? current.filter((v) => v !== value) : [...current, value];
      return { ...prev, [key]: next };
    });
  };

  return (
    <section aria-label="Filtros do painel" className="mx-auto max-w-7xl px-4 pt-4">
      <div className="ds-card p-3!">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label htmlFor="filtro-periodo" className="mb-1 block text-xs font-medium text-slate-300">
              Período
            </label>
            <select
              id="filtro-periodo"
              value={filters.period}
              onChange={(e) =>
                updateFilters({ period: e.target.value as DashboardFilters["period"] })
              }
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="mensal">Mensal (NOV / DEZ)</option>
              <option value="quarter">Quarter</option>
              <option value="semestral">Semestral</option>
              <option value="anual">Anual</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="filtro-busca" className="mb-1 block text-xs font-medium text-slate-300">
              Agente ou BP
            </label>
            <input
              id="filtro-busca"
              type="search"
              value={filters.q}
              onChange={(e) => updateFilters({ q: e.target.value })}
              placeholder="Ex.: nome ou matrícula BP"
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filtro-sag" className="mb-1 block text-xs font-medium text-slate-300">
              SAG principal
            </label>
            <select
              id="filtro-sag"
              value={filters.sag[0] ?? ""}
              onChange={(e) =>
                updateFilters({ sag: e.target.value ? [e.target.value] : [] })
              }
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="">Todos os SAGs</option>
              <option value="HVC">HVC</option>
              <option value="PV">PV</option>
              <option value="FFP">FFP</option>
              <option value="REEMBOLSO">REEMBOLSO</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
            <button
              type="button"
              aria-expanded={isDrawerOpen}
              aria-controls="drawer-filtros-avancados"
              onClick={() => setIsDrawerOpen(true)}
              className="ds-btn ds-btn--ghost flex-1 md:flex-none"
            >
              Filtros
              <span
                aria-live="polite"
                className="rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary-soft tabular-nums"
              >
                {activeFilterCount}
              </span>
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="ds-btn ds-btn--ghost px-2.5! text-xs! text-muted-foreground"
            >
              Limpar
            </button>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5 text-xs">
            <span className="text-slate-400">Ativos:</span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-indigo-200 hover:bg-indigo-500/20 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                {chip.label}
                <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {isDrawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="drawer-filtros-avancados"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-filtros-titulo"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-800 bg-slate-950 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h2 id="drawer-filtros-titulo" className="text-base font-semibold">
                  Filtros avançados
                </h2>
                <p className="text-xs text-slate-400">
                  Alterações ficam em rascunho até clicar em Aplicar
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar filtros avançados"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Site
                </span>
                <div className="flex gap-2">
                  {["SP", "SSA"].map((site) => {
                    const active = draft.site.includes(site);
                    return (
                      <button
                        key={site}
                        type="button"
                        onClick={() => toggleCsvDraft("site", site)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                          active
                            ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                            : "border-slate-700 bg-slate-900 text-slate-300"
                        }`}
                      >
                        {site}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Modelo de trabalho
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["home", "Home"],
                      ["presencial", "Presencial"],
                      ["voz", "Voz"],
                      ["no_voz", "Não voz"],
                    ] as const
                  ).map(([val, label]) => {
                    const active = draft.workMode.includes(val);
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => toggleCsvDraft("workMode", val)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                          active
                            ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                            : "border-slate-700 bg-slate-900 text-slate-300"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <input
                  type="checkbox"
                  checked={draft.hideInvalidData}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, hideInvalidData: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-950 focus:ring-2 focus:ring-indigo-400"
                />
                <span className="text-xs leading-relaxed text-slate-300">
                  <strong className="block text-sm font-medium text-slate-100">
                    Ocultar registros técnicos / inválidos
                  </strong>
                  Exclui N/A, INVALIDO, ERROR, NÃO IDENTIFICADO e NO INFORMADO.
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-popover px-5 py-3">
              <button
                type="button"
                onClick={() => setDraft(filters)}
                className="ds-btn ds-btn--ghost"
              >
                Restaurar rascunho
              </button>
              <button
                type="button"
                onClick={handleApplyDraft}
                className="ds-btn ds-btn--primary px-5!"
              >
                Aplicar filtros
              </button>
            </div>
          </aside>
        </>
      )}
    </section>
  );
}
