import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type PeriodOption = "mensal" | "quarter" | "semestral" | "anual";
export type SagPresetId =
  | "SP_HOME"
  | "SP_PRESENCIAL"
  | "SP_VOZ"
  | "SP_NO_VOZ"
  | "SSA_HOME"
  | "SSA_PRESENCIAL"
  | "SSA_VOZ"
  | "SSA_NO_VOZ";

export interface DashboardFilters {
  from: string;
  to: string;
  period: PeriodOption;
  months: string[];
  q: string;
  supervisor: string[];
  bp: string[];
  uf: string[];
  site: string[];
  workMode: string[];
  channel: string[];
  turno: string[];
  contactChannel: string[];
  sag: string[];
  type: string[];
  safra: string[];
  callState: string[];
  hideInvalidData: boolean;
  preset?: SagPresetId | undefined;
}

export const DEFAULT_FILTERS: DashboardFilters = {
  from: "",
  to: "",
  period: "mensal",
  months: ["NOV", "DEZ"],
  q: "",
  supervisor: [],
  bp: [],
  uf: [],
  site: [],
  workMode: [],
  channel: [],
  turno: [],
  contactChannel: [],
  sag: [],
  type: [],
  safra: [],
  callState: [],
  hideInvalidData: false,
};

const SAG_PRESETS: Record<SagPresetId, Partial<DashboardFilters>> = {
  SP_HOME: { site: ["SP"], workMode: ["home"] },
  SP_PRESENCIAL: { site: ["SP"], workMode: ["presencial"] },
  SP_VOZ: { site: ["SP"], workMode: ["voz"] },
  SP_NO_VOZ: { site: ["SP"], workMode: ["no_voz"] },
  SSA_HOME: { site: ["SSA"], workMode: ["home"] },
  SSA_PRESENCIAL: { site: ["SSA"], workMode: ["presencial"] },
  SSA_VOZ: { site: ["SSA"], workMode: ["voz"] },
  SSA_NO_VOZ: { site: ["SSA"], workMode: ["no_voz"] },
};

function parseCsv(params: URLSearchParams, key: string): string[] {
  const raw = params.get(key);
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseFiltersFromSearch(search: string): DashboardFilters {
  const params = new URLSearchParams(search);
  const periodRaw = params.get("period");
  const period: PeriodOption =
    periodRaw === "quarter" || periodRaw === "semestral" || periodRaw === "anual"
      ? periodRaw
      : "mensal";

  const monthsFromCsv = parseCsv(params, "months");
  const legacyMonth = params.get("month");
  const months =
    monthsFromCsv.length > 0
      ? monthsFromCsv
      : legacyMonth && legacyMonth !== "todos"
        ? [legacyMonth]
        : DEFAULT_FILTERS.months;

  const presetRaw = params.get("preset") as SagPresetId | null;
  const preset = presetRaw && presetRaw in SAG_PRESETS ? presetRaw : undefined;

  return {
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    period,
    months,
    q: (params.get("q") ?? "").slice(0, 80),
    supervisor: parseCsv(params, "sup"),
    bp: parseCsv(params, "bp"),
    uf: parseCsv(params, "uf"),
    site: parseCsv(params, "site"),
    workMode: parseCsv(params, "work_mode"),
    channel: parseCsv(params, "channel"),
    turno: parseCsv(params, "turno"),
    contactChannel: parseCsv(params, "contact_ch"),
    sag: parseCsv(params, "sag"),
    type: parseCsv(params, "type"),
    safra: parseCsv(params, "safra"),
    callState: parseCsv(params, "call_state"),
    hideInvalidData: params.get("clean") === "1",
    preset,
  };
}

export function serializeFiltersToParams(filters: DashboardFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.period !== DEFAULT_FILTERS.period) params.set("period", filters.period);

  const sortedMonths = [...filters.months].sort();
  const defaultMonthsSorted = [...DEFAULT_FILTERS.months].sort();
  if (JSON.stringify(sortedMonths) !== JSON.stringify(defaultMonthsSorted)) {
    params.set("months", sortedMonths.join(","));
  }

  const trimmedQ = filters.q.trim().slice(0, 80);
  if (trimmedQ) params.set("q", trimmedQ);

  const setCsv = (key: string, values: string[]) => {
    if (values.length > 0) params.set(key, [...new Set(values)].sort().join(","));
  };

  setCsv("sup", filters.supervisor);
  setCsv("bp", filters.bp);
  setCsv("uf", filters.uf);
  setCsv("site", filters.site);
  setCsv("work_mode", filters.workMode);
  setCsv("channel", filters.channel);
  setCsv("turno", filters.turno);
  setCsv("contact_ch", filters.contactChannel);
  setCsv("sag", filters.sag);
  setCsv("type", filters.type);
  setCsv("safra", filters.safra);
  setCsv("call_state", filters.callState);

  if (filters.hideInvalidData) params.set("clean", "1");
  if (filters.preset) params.set("preset", filters.preset);

  return params;
}

export function useDashboardFilters() {
  const [filters, setFilters] = useState<DashboardFilters>(() =>
    typeof window !== "undefined"
      ? parseFiltersFromSearch(window.location.search)
      : DEFAULT_FILTERS,
  );
  const [debouncedQ, setDebouncedQ] = useState(filters.q);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(filters.q), 250);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const nextFilters: DashboardFilters = { ...filters, q: debouncedQ };
    const qs = serializeFiltersToParams(nextFilters).toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [filters, debouncedQ]);

  useEffect(() => {
    const onPopState = () => {
      setFilters(parseFiltersFromSearch(window.location.search));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const updateFilters = useCallback((patch: Partial<DashboardFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch, preset: undefined }));
  }, []);

  const applySagPreset = useCallback((presetId: SagPresetId) => {
    const batch = SAG_PRESETS[presetId];
    setFilters((prev) => ({ ...prev, ...batch, preset: presetId }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.from || filters.to) count += 1;
    if (filters.period !== DEFAULT_FILTERS.period) count += 1;
    if (filters.q.trim()) count += 1;
    const arrays = [
      filters.supervisor,
      filters.bp,
      filters.uf,
      filters.site,
      filters.workMode,
      filters.channel,
      filters.turno,
      filters.contactChannel,
      filters.sag,
      filters.type,
      filters.safra,
      filters.callState,
    ];
    count += arrays.filter((arr) => arr.length > 0).length;
    if (filters.hideInvalidData) count += 1;
    return count;
  }, [filters]);

  const effectiveFilters = useMemo(
    () => ({ ...filters, q: debouncedQ }),
    [filters, debouncedQ],
  );

  return {
    filters,
    effectiveFilters,
    activeFilterCount,
    updateFilters,
    applySagPreset,
    resetFilters,
  };
}
