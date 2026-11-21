import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { getPainelDataset } from "@/lib/painel-data.functions";

const PAGE_SIZE = 1000;

type DatasetTable = "nps_records" | "fcr_records" | "quartis_records";

type CachedStore = {
  filterOptions: Record<string, unknown>;
  npsMap: Map<string, Record<string, unknown>>;
  fcrMap: Map<string, Record<string, unknown>>;
  quartisMap: Map<string, Record<string, unknown>>;
  lastSyncAt: string;
  usingLegacyFallback: boolean;
};

let store: CachedStore | null = null;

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

async function fetchPaginated(
  table: DatasetTable,
  sinceIso?: string,
): Promise<Record<string, unknown>[]> {
  let countQuery = supabase.from(table).select("*", { count: "exact", head: true });
  if (sinceIso) countQuery = countQuery.gte("updated_at", sinceIso);

  const { count, error: countErr } = await countQuery;
  if (countErr || !count || count === 0) return [];

  const totalPages = Math.ceil(count / PAGE_SIZE);
  const pagePromises = Array.from({ length: totalPages }, (_, pageIdx) => {
    const from = pageIdx * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let q = supabase.from(table).select("*").range(from, to);
    if (sinceIso) q = q.gte("updated_at", sinceIso);
    return q;
  });

  const results = await Promise.all(pagePromises);
  const rows: Record<string, unknown>[] = [];
  for (const res of results) {
    if (res.error) throw res.error;
    if (res.data) rows.push(...(res.data as Record<string, unknown>[]));
  }
  return rows;
}

async function pruneDeletedKeys(
  table: DatasetTable,
  targetMap: Map<string, Record<string, unknown>>,
) {
  const { count } = await supabase.from(table).select("row_key", { count: "exact", head: true });
  if (!count) {
    targetMap.clear();
    return;
  }

  const totalPages = Math.ceil(count / PAGE_SIZE);
  const pages = await Promise.all(
    Array.from({ length: totalPages }, (_, idx) =>
      supabase
        .from(table)
        .select("row_key")
        .range(idx * PAGE_SIZE, (idx + 1) * PAGE_SIZE - 1),
    ),
  );

  const activeKeys = new Set<string>();
  for (const p of pages) {
    if (p.data) {
      for (const item of p.data) {
        if (typeof item.row_key === "string") activeKeys.add(item.row_key);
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

  const { data: userData } = await supabase.auth.getUser();
  const email = userData.user?.email;
  if (!isAllowedEmail(email)) {
    throw new Error("FORBIDDEN_EMAIL_DOMAIN");
  }

  const syncStartedAt = new Date(Date.now() - 5000).toISOString();
  const [optionsRes, rawNps, rawFcr, rawQuartis] = await Promise.all([
    supabase.from("painel_filter_options").select("options").eq("id", 1).maybeSingle(),
    fetchPaginated("nps_records"),
    fetchPaginated("fcr_records"),
    fetchPaginated("quartis_records"),
  ]);

  if (rawNps.length === 0 && rawFcr.length === 0 && rawQuartis.length === 0) {
    return loadFromLegacyJsonFallback();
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
}

export async function syncPainelDataIncremental(meta?: {
  dataset?: string;
  deleted_count?: number;
}) {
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