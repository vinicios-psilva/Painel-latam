import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { getPainelDataset } from "@/lib/painel-data.functions";

const PAGE_SIZE = 1500;
const MAX_CONCURRENT_REQUESTS = 4;
const LOCAL_CACHE_KEY = "latam-painel-cache-v1";
const LOCAL_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 12; // 12h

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
  versions: Record<string, number>;
  lastSyncAt: string;
  usingLegacyFallback: boolean;
};

type PersistedCachePayload = {
  savedAt: number;
  lastSyncAt: string;
  versions: Record<string, number>;
  filterOptions: Record<string, unknown>;
  npsRows: Record<string, unknown>[];
  fcrRows: Record<string, unknown>[];
  quartisRows: Record<string, unknown>[];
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

function buildPayloadFromStore(currentStore: CachedStore) {
  return {
    filterOptions: currentStore.filterOptions,
    npsData: Array.from(currentStore.npsMap.values()),
    fcrData: Array.from(currentStore.fcrMap.values()),
    quartisData: Array.from(currentStore.quartisMap.values()),
  };
}

function hydrateStoreFromPersisted(raw: PersistedCachePayload): CachedStore {
  const npsMap = new Map<string, Record<string, unknown>>();
  for (const r of raw.npsRows) {
    npsMap.set(String(r["row_key"]), r);
  }
  const fcrMap = new Map<string, Record<string, unknown>>();
  for (const r of raw.fcrRows) {
    fcrMap.set(String(r["row_key"]), r);
  }
  const quartisMap = new Map<string, Record<string, unknown>>();
  for (const r of raw.quartisRows) {
    quartisMap.set(String(r["row_key"]), r);
  }

  return {
    filterOptions: raw.filterOptions ?? {},
    npsMap,
    fcrMap,
    quartisMap,
    versions: raw.versions ?? {},
    lastSyncAt: raw.lastSyncAt,
    usingLegacyFallback: false,
  };
}

function readLocalCache(): CachedStore | null {
  if (typeof window === "undefined") return null;
  try {
    const text = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!text) return null;
    const parsed = JSON.parse(text) as PersistedCachePayload;
    if (!parsed || Date.now() - parsed.savedAt > LOCAL_CACHE_MAX_AGE_MS) {
      return null;
    }
    if (!parsed.npsRows?.length && !parsed.fcrRows?.length && !parsed.quartisRows?.length) {
      return null;
    }
    return hydrateStoreFromPersisted(parsed);
  } catch {
    return null;
  }
}

function writeLocalCache(currentStore: CachedStore): void {
  if (typeof window === "undefined" || currentStore.usingLegacyFallback) return;
  try {
    const payload: PersistedCachePayload = {
      savedAt: Date.now(),
      lastSyncAt: currentStore.lastSyncAt,
      versions: currentStore.versions,
      filterOptions: currentStore.filterOptions,
      npsRows: Array.from(currentStore.npsMap.values()),
      fcrRows: Array.from(currentStore.fcrMap.values()),
      quartisRows: Array.from(currentStore.quartisMap.values()),
    };
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Se exceder cota do localStorage em algum navegador, mantém em memória sem falhar
  }
}

async function fetchRemoteVersions(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("painel_sync_meta")
    .select("dataset,version");

  if (error || !data) return {};
  const map: Record<string, number> = {};
  for (const row of data) {
    if (row.dataset) {
      map[row.dataset] = Number(row.version) || 0;
    }
  }
  return map;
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
      .range(from, to);

    if (sinceIso) {
      q = q.gte("updated_at", sinceIso);
    }

    const { data, error } = await q.returns<Record<string, unknown>[]>();
    if (!error) {
      return data ?? [];
    }

    if (attempt === retries) {
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
  }

  return [];
}

async function fetchAllRowsFast(
  table: DatasetTable,
  sinceIso?: string,
): Promise<Record<string, unknown>[]> {
  const columns = TABLE_SELECT_COLUMNS[table];
  const allRows: Record<string, unknown>[] = [];

  // Primeira página define se há mais dados sem exigir COUNT(*) pesado
  const firstPage = await fetchPageWithRetry(table, columns, 0, PAGE_SIZE - 1, sinceIso);
  allRows.push(...firstPage);
  if (firstPage.length < PAGE_SIZE) {
    return allRows;
  }

  // Busca em ondas controladas até receber uma página menor que PAGE_SIZE
  let pageIdx = 1;
  while (true) {
    const batchIndexes = Array.from({ length: MAX_CONCURRENT_REQUESTS }, (_, i) => pageIdx + i);
    const tasks = batchIndexes.map((idx) => {
      const from = idx * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      return () => fetchPageWithRetry(table, columns, from, to, sinceIso);
    });

    const pages = await runWithConcurrencyLimit(tasks, MAX_CONCURRENT_REQUESTS);
    let reachedEnd = false;
    for (const p of pages) {
      allRows.push(...p);
      if (p.length < PAGE_SIZE) {
        reachedEnd = true;
        break;
      }
    }
    if (reachedEnd) break;
    pageIdx += MAX_CONCURRENT_REQUESTS;
  }

  return allRows;
}

async function pruneDeletedKeys(
  table: DatasetTable,
  targetMap: Map<string, Record<string, unknown>>,
) {
  const activeKeys = new Set<string>();
  let pageIdx = 0;

  while (true) {
    const batchIndexes = Array.from({ length: MAX_CONCURRENT_REQUESTS }, (_, i) => pageIdx + i);
    const tasks = batchIndexes.map((idx) => {
      const from = idx * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      return () => fetchPageWithRetry(table, "row_key", from, to);
    });

    const pages = await runWithConcurrencyLimit(tasks, MAX_CONCURRENT_REQUESTS);
    let reachedEnd = false;
    for (const p of pages) {
      for (const item of p) {
        if (typeof item["row_key"] === "string") {
          activeKeys.add(item["row_key"]);
        }
      }
      if (p.length < PAGE_SIZE) {
        reachedEnd = true;
        break;
      }
    }
    if (reachedEnd) break;
    pageIdx += MAX_CONCURRENT_REQUESTS;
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
    versions: {},
    lastSyncAt: new Date().toISOString(),
    usingLegacyFallback: true,
  };

  return { filterOptions, npsData, fcrData, quartisData };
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
      const { data: sessionData } = await supabase.auth.getSession();
      let email = sessionData.session?.user?.email;
      if (!email) {
        const { data: userData } = await supabase.auth.getUser();
        email = userData.user?.email;
      }

      if (!isAllowedEmail(email)) {
        throw new Error("FORBIDDEN_EMAIL_DOMAIN");
      }

      // 1. Tenta hidratar do cache local antes de baixar tudo novamente
      const cached = readLocalCache();
      if (cached) {
        const remoteVersions = await fetchRemoteVersions();
        const hasVersionMeta = Object.keys(remoteVersions).length > 0;
        const isUpToDate =
          !hasVersionMeta ||
          (["npsData", "fcrData", "quartisData", "filterOptions"] as const).every(
            (ds) => !remoteVersions[ds] || remoteVersions[ds] === cached.versions[ds],
          );

        if (isUpToDate) {
          store = cached;
          return buildPayloadFromStore(store);
        }
      }

      const syncStartedAt = new Date(Date.now() - 5000).toISOString();
      const [remoteVersions, optionsRes] = await Promise.all([
        fetchRemoteVersions(),
        supabase.from("painel_filter_options").select("options").eq("id", 1).maybeSingle(),
      ]);

      // Carrega tabelas em sequência curta com concorrência interna controlada (evita saturar Free Tier)
      const rawNps = await fetchAllRowsFast("nps_records");
      const rawFcr = await fetchAllRowsFast("fcr_records");
      const rawQuartis = await fetchAllRowsFast("quartis_records");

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
        versions: remoteVersions,
        lastSyncAt: syncStartedAt,
        usingLegacyFallback: false,
      };

      writeLocalCache(store);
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
  version?: number;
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
    if (meta?.version) store.versions["filterOptions"] = meta.version;
  }

  if (!ds || ds === "npsData") {
    const delta = await fetchAllRowsFast("nps_records", sinceIso);
    for (const r of delta) {
      store.npsMap.set(String(r["row_key"]), mapRowFields("nps_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("nps_records", store.npsMap);
    if (meta?.version) store.versions["npsData"] = meta.version;
  }

  if (!ds || ds === "fcrData") {
    const delta = await fetchAllRowsFast("fcr_records", sinceIso);
    for (const r of delta) {
      store.fcrMap.set(String(r["row_key"]), mapRowFields("fcr_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("fcr_records", store.fcrMap);
    if (meta?.version) store.versions["fcrData"] = meta.version;
  }

  if (!ds || ds === "quartisData") {
    const delta = await fetchAllRowsFast("quartis_records", sinceIso);
    for (const r of delta) {
      store.quartisMap.set(String(r["row_key"]), mapRowFields("quartis_records", r));
    }
    if (hasDeletes) await pruneDeletedKeys("quartis_records", store.quartisMap);
    if (meta?.version) store.versions["quartisData"] = meta.version;
  }

  store.lastSyncAt = nextSyncAt;
  writeLocalCache(store);
  return buildPayloadFromStore(store);
}

