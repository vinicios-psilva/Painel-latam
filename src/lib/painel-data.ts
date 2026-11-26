import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { getPainelDataset } from "@/lib/painel-data.functions";

const PAGE_SIZE = 1000;
const MAX_CONCURRENT_REQUESTS = 3;

type DatasetTable = "nps_records" | "fcr_records" | "quartis_records";

const TABLE_SELECT_COLUMNS: Record<DatasetTable, string> = {
  nps_records: [
    "row_key",
    "mes",
    "tipo",
    "estado",
    "site",
    "modelo",
    "canal",
    "canal_contato",
    "turno",
    "sag",
    "safra",
    "estado_chamada",
    "supervisor",
    "agente",
    "bp_agente",
    "agente_formatado",
    "semana",
    "data",
    "motivo",
    "d",
    "n",
    "p",
    "q_nps_m",
  ].join(","),
  fcr_records: [
    "row_key",
    "mes",
    "tipo",
    "estado",
    "site",
    "modelo",
    "canal",
    "canal_contato",
    "turno",
    "sag",
    "safra",
    "estado_chamada",
    "supervisor",
    "agente",
    "bp_agente",
    "agente_formatado",
    "semana",
    "data",
    "sim",
    "nao",
    "dur_voz_sum",
    "dur_voz_n",
    "dur_novoz_sum",
    "dur_novoz_n",
  ].join(","),
  quartis_records: [
    "row_key",
    "mes",
    "tipo",
    "bp_agente",
    "agente",
    "agente_formatado",
    "sag",
    "supervisor",
    "estado",
    "site",
    "modelo",
    "canal",
    "safra",
    "estado_chamada",
    "semana",
    "data",
    "corte_qtd",
    "rechamada_qtd",
    "transf_qtd",
    "total_chamadas",
    "q_corte_m",
    "q_rechamada_m",
    "q_transf_m",
    "q_nps_m",
  ].join(","),
};

type CachedStore = {
  filterOptions: Record<string, unknown>;
  npsMap: Map<string, Record<string, unknown>>;
  fcrMap: Map<string, Record<string, unknown>>;
  quartisMap: Map<string, Record<string, unknown>>;
  lastSyncAt: string;
  usingLegacyFallback: boolean;
};

let store: CachedStore | null = null;
let inFlightLoad: Promise<{
  filterOptions: Record<string, unknown>;
  npsData: Record<string, unknown>[];
  fcrData: Record<string, unknown>[];
  quartisData: Record<string, unknown>[];
}> | null = null;

function mapRowFields(table: DatasetTable, r: Record<string, unknown>): Record<string, unknown> {
  if (table === "quartis_records") {
    return {
      ...r,
      estadoChamada: r["estado_chamada"] ?? "N/A",
    };
  }
  return {
    ...r,
    canalContato: r["canal_contato"] ?? "N/A",
    estadoChamada: r["estado_chamada"] ?? "N/A",
  };
}

async function runWithConcurrencyLimit<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
): Promise<T[]> {
  const results = new Array<T>(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      const task = tasks[current];
      if (task) {
        results[current] = await task();
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function fetchPageWithRetry(
  table: DatasetTable,
  columns: string,
  from: number,
  to: number,
  sinceIso?: string,
  retries = 2,
): Promise<Record<string, unknown>[]> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    let q = supabase
      .from(table)
      .select(columns)
      .order("row_key", { ascending: true })
      .range(from, to)
      .returns<Record<string, unknown>[]>();

    if (sinceIso) {
      q = q.gte("updated_at", sinceIso);
    }

    const { data, error } = await q;
    if (!error) {
      return data ?? [];
    }

    if (attempt === retries) {
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
  }

  return [];
}

async function fetchPaginated(
  table: DatasetTable,
  sinceIso?: string,
): Promise<Record<string, unknown>[]> {
  let countQuery = supabase.from(table).select("row_key", { count: "exact", head: true });
  if (sinceIso) countQuery = countQuery.gte("updated_at", sinceIso);

  const { count, error: countErr } = await countQuery;
  if (countErr) throw countErr;
  if (!count || count === 0) return [];

  const columns = TABLE_SELECT_COLUMNS[table];
  const totalPages = Math.ceil(count / PAGE_SIZE);

  const tasks = Array.from({ length: totalPages }, (_, pageIdx) => {
    const from = pageIdx * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    return () => fetchPageWithRetry(table, columns, from, to, sinceIso);
  });

  const pages = await runWithConcurrencyLimit(tasks, MAX_CONCURRENT_REQUESTS);
  const rows: Record<string, unknown>[] = [];
  for (const pageRows of pages) {
    rows.push(...pageRows);
  }
  return rows;
}

async function pruneDeletedKeys(
  table: DatasetTable,
  targetMap: Map<string, Record<string, unknown>>,
) {
  const { count, error } = await supabase
    .from(table)
    .select("row_key", { count: "exact", head: true });

  if (error) throw error;
  if (!count) {
    targetMap.clear();
    return;
  }

  const totalPages = Math.ceil(count / PAGE_SIZE);
  const tasks = Array.from({ length: totalPages }, (_, idx) => {
    const from = idx * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    return () => fetchPageWithRetry(table, "row_key", from, to);
  });

  const pages = await runWithConcurrencyLimit(tasks, MAX_CONCURRENT_REQUESTS);
  const activeKeys = new Set<string>();
  for (const pageRows of pages) {
    for (const item of pageRows) {
      if (typeof item["row_key"] === "string") {
        activeKeys.add(item["row_key"]);
      }
    }
  }

  for (const existingKey of targetMap.keys()) {
    if (!activeKeys.has(existingKey)) {
      targetMap.delete(existingKey);
    }
  }
}

async function loadFromLegacyJsonFallback() {
  const [optRes, npsRes, fcrRes, quartisRes] = await Promise.all([
    getPainelDataset({ data: { name: "filterOptions" } }),
    getPainelDataset({ data: { name: "npsData" } }),
    getPainelDataset({ data: { name: "fcrData" } }),
    getPainelDataset({ data: { name: "quartisData" } }),
  ]);

  const filterOptions = JSON.parse(optRes.json) as Record<string, unknown>;
  const npsData = JSON.parse(npsRes.json) as Record<string, unknown>[];
  const fcrData = JSON.parse(fcrRes.json) as Record<string, unknown>[];
  const quartisData = JSON.parse(quartisRes.json) as Record<string, unknown>[];

  store = {
    filterOptions,
    npsMap: new Map(npsData.map((r, i) => [String(i), r])),
    fcrMap: new Map(fcrData.map((r, i) => [String(i), r])),
    quartisMap: new Map(quartisData.map((r, i) => [String(i), r])),
    lastSyncAt: new Date().toISOString(),
    usingLegacyFallback: true,
  };

  return { filterOptions, npsData, fcrData, quartisData };
}

function buildPayloadFromStore(currentStore: CachedStore) {
  return {
    filterOptions: currentStore.filterOptions,
    npsData: Array.from(currentStore.npsMap.values()),
    fcrData: Array.from(currentStore.fcrMap.values()),
    quartisData: Array.from(currentStore.quartisMap.values()),
  };
}

export async function loadPainelData() {
  if (store && !store.usingLegacyFallback && store.npsMap.size > 0) {
    return buildPayloadFromStore(store);
  }

  if (inFlightLoad) {
    return inFlightLoad;
  }

  inFlightLoad = (async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const email = userData.user?.email;
      if (!isAllowedEmail(email)) {
        throw new Error("FORBIDDEN_EMAIL_DOMAIN");
      }

      const syncStartedAt = new Date(Date.now() - 5000).toISOString();

      // Carrega sequencialmente por dataset para não saturar conexões nem estourar timeout
      const optionsRes = await supabase
        .from("painel_filter_options")
        .select("options")
        .eq("id", 1)
        .maybeSingle();

      const rawNps = await fetchPaginated("nps_records");
      const rawFcr = await fetchPaginated("fcr_records");
      const rawQuartis = await fetchPaginated("quartis_records");

      if (rawNps.length === 0 && rawFcr.length === 0 && rawQuartis.length === 0) {
        return await loadFromLegacyJsonFallback();
      }

      const npsMap = new Map<string, Record<string, unknown>>();
      for (const r of rawNps) {
        npsMap.set(String(r["row_key"]), mapRowFields("nps_records", r));
      }

      const fcrMap = new Map<string, Record<string, unknown>>();
      for (const r of rawFcr) {
        fcrMap.set(String(r["row_key"]), mapRowFields("fcr_records", r));
      }

      const quartisMap = new Map<string, Record<string, unknown>>();
      for (const r of rawQuartis) {
        quartisMap.set(String(r["row_key"]), mapRowFields("quartis_records", r));
      }

      store = {
        filterOptions: (optionsRes.data?.options as Record<string, unknown>) ?? {},
        npsMap,
        fcrMap,
        quartisMap,
        lastSyncAt: syncStartedAt,
        usingLegacyFallback: false,
      };

      return buildPayloadFromStore(store);
    } finally {
      inFlightLoad = null;
    }
  })();

  return inFlightLoad;
}

export async function syncPainelDataIncremental(meta?: {
  dataset?: string;
  deleted_count?: number;
}) {
  if (inFlightLoad) {
    return inFlightLoad;
  }

  if (!store || store.usingLegacyFallback) {
    store = null;
    return loadPainelData();
  }

  const sinceIso = store.lastSyncAt;
  const nextSyncAt = new Date(Date.now() - 3000).toISOString();
  const ds = meta?.dataset;
  const hasDeletes = (meta?.deleted_count ?? 0) > 0;

  if (!ds || ds === "filterOptions") {
    const { data } = await supabase
      .from("painel_filter_options")
      .select("options")
      .eq("id", 1)
      .maybeSingle();
    if (data?.options) {
      store.filterOptions = data.options as Record<string, unknown>;
    }
  }

  if (!ds || ds === "npsData") {
    const delta = await fetchPaginated("nps_records", sinceIso);
    for (const r of delta) {
      store.npsMap.set(String(r["row_key"]), mapRowFields("nps_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("nps_records", store.npsMap);
  }

  if (!ds || ds === "fcrData") {
    const delta = await fetchPaginated("fcr_records", sinceIso);
    for (const r of delta) {
      store.fcrMap.set(String(r["row_key"]), mapRowFields("fcr_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("fcr_records", store.fcrMap);
  }

  if (!ds || ds === "quartisData") {
    const delta = await fetchPaginated("quartis_records", sinceIso);
    for (const r of delta) {
      store.quartisMap.set(String(r["row_key"]), mapRowFields("quartis_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("quartis_records", store.quartisMap);
  }

  store.lastSyncAt = nextSyncAt;
  return buildPayloadFromStore(store);
}