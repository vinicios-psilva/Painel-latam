export interface ZoneMetric {
  id: "excelencia" | "qualidade" | "aperfeicoamento" | "critica";
  label: string;
  range: string;
  dezCount: number;
  novCount: number;
}

export interface KpiAndZonesProps {
  npsScore: number;
  sampleCount: number;
  periodLabel: string;
  deltaVsQuarter: number;
  deltaLabel?: string | undefined;
  m1Label?: string | undefined;
  m2Label?: string | undefined;
  recordMonthLabel: string;
  recordScore: number;
  zones: ZoneMetric[];
  reconciliationNote?: string | undefined;
  embedded?: boolean | undefined;
}

function formatPct1(value: number, total: number): string {
  if (total <= 0) return "0,0%";
  return `${((value / total) * 100).toFixed(1).replace(".", ",")}%`;
}

const ZONE_STYLES: Record<ZoneMetric["id"], string> = {
  excelencia: "text-emerald-300",
  qualidade: "text-sky-300",
  aperfeicoamento: "text-amber-300",
  critica: "text-rose-300",
};

export function KpiAndZonesSection({
  npsScore,
  sampleCount,
  periodLabel,
  deltaVsQuarter,
  deltaLabel,
  m1Label = "NOV",
  m2Label = "DEZ",
  recordMonthLabel,
  recordScore,
  zones,
  reconciliationNote,
  embedded = false,
}: KpiAndZonesProps) {
  const dezTotal = zones.reduce((acc, z) => acc + z.dezCount, 0);
  const novTotal = zones.reduce((acc, z) => acc + z.novCount, 0);

  const deltaSign = deltaVsQuarter >= 0 ? "▲" : "▼";
  const deltaText =
    deltaLabel ??
    `${deltaVsQuarter >= 0 ? "+" : ""}${deltaVsQuarter} pts vs quarterização base`;

  return (
    <section
      aria-label="Indicadores consolidados"
      className={embedded ? "space-y-3" : "mx-auto max-w-7xl space-y-3 px-4 py-4"}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <article className="ds-card ds-card--kpi border-emerald-500/35 md:col-span-8">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                NPS Geral (Filtrado)
              </p>
              <p className="text-xs text-muted-foreground">{periodLabel}</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 tabular-nums">
              n = {sampleCount.toLocaleString("pt-BR")}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <span
              className={`text-4xl font-bold tracking-tight tabular-nums ${
                npsScore < 0 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {npsScore} pts
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs text-foreground tabular-nums">
              <span aria-hidden="true">{deltaSign}</span> {deltaText}
            </span>
          </div>
        </article>

        <article className="ds-card ds-card--kpi md:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Mês recorde (Meta)
          </p>
          <p className="text-xs text-muted-foreground">Marca histórica fora do recorte</p>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-amber-300 tabular-nums">
              {recordMonthLabel} · {recordScore} pts
            </span>
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {zones.map((zone) => (
          <article key={zone.id} className="ds-card">
            <div
              className={`flex items-center justify-between text-xs font-semibold ${ZONE_STYLES[zone.id]}`}
            >
              <span>{zone.label}</span>
              <span className="font-normal text-muted-foreground tabular-nums">{zone.range}</span>
            </div>
            <div className="mt-2.5 space-y-1 text-sm tabular-nums">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">{m2Label}</span>
                <strong className="font-semibold text-foreground">
                  {zone.dezCount.toLocaleString("pt-BR")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({formatPct1(zone.dezCount, dezTotal)})
                  </span>
                </strong>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">{m1Label}</span>
                <span className="text-foreground/85">
                  {zone.novCount.toLocaleString("pt-BR")}{" "}
                  <span className="text-xs text-muted-foreground">
                    ({formatPct1(zone.novCount, novTotal)})
                  </span>
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="text-xs text-muted-foreground tabular-nums">
        {reconciliationNote ??
          `Nota de escopo: percentuais por zona usam 1 casa decimal (bases de agentes — ${m2Label}: ${dezTotal.toLocaleString("pt-BR")} · ${m1Label}: ${novTotal.toLocaleString("pt-BR")}) e podem diferir do KPI acumulado por critérios de elegibilidade.`}
      </p>
    </section>
  );
}
