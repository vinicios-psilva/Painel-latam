import { supabase } from "@/integrations/supabase/client";
import { readCachedDataset, writeCachedDataset } from "@/lib/painel-cache";

export type NpsRow = {
  mes: string;
  tipo: string;
  estado: string;
  site: string;
  modelo: string;
  canal: string;
  canalContato: string;
  turno: string;
  sag: string;
  safra: string;
  estadoChamada: string;
  supervisor: string;
  agente: string;
  bp_agente: string;
  agente_formatado: string;
  semana: number;
  data: string;
  motivo: string;
  d: number;
  n: number;
  p: number;
  q_nps_m: string;
};

export type FcrRow = {
  mes: string;
  tipo: string;
  estado: string;
  site: string;
  modelo: string;
  canal: string;
  canalContato: string;
  turno: string;
  sag: string;
  safra: string;
  estadoChamada: string;
  supervisor: string;
  agente: string;
  bp_agente: string;
  agente_formatado: string;
  semana: number;
  data: string;
  sim: number;
  nao: number;
  dur_voz_sum: number;
  dur_voz_n: number;
  dur_novoz_sum: number;
  dur_novoz_n: number;
};

export type QuartisRow = {
  mes: string;
  tipo: string;
  bp_agente: string;
  agente: string;
  agente_formatado: string;
  sag: string;
  supervisor: string;
  estado: string;
  site: string;
  modelo: string;
  canal: string;
  safra: string;
  estadoChamada: string;
  semana: number;
  data: string;
  corte_qtd: number;
  rechamada_qtd: number;
  transf_qtd: number;
  total_chamadas: number;
  q_corte_m: string;
  q_rechamada_m: string;
  q_transf_m: string;
  q_nps_m: string;
};

export type FilterOptions = {
  mes: string[];
  semana: number[];
  supervisor: string[];
  agente_filtro: string[];
  sag: string[];
  tipo: string[];
  estado: string[];
  site: string[];
  modelo: string[];
  canal: string[];
  turno: string[];
  canalContato: string[];
  safra: string[];
  estadoChamada: string[];
};

export type PainelDataPayload = {
  npsData: NpsRow[];
  fcrData: FcrRow[];
  quartisData: QuartisRow[];
  filterOptions: FilterOptions;
  versions?: Record<string, string>;
};

const EMPTY_FILTER_OPTIONS: FilterOptions = {
  mes: [],
  semana: [],
  supervisor: [],
  agente_filtro: [],
  sag: [],
  tipo: [],
  estado: [],
  site: [],
  modelo: [],
  canal: [],
  turno: [],
  canalContato: [],
  safra: [],
  estadoChamada: [],
};

const PAGE_SIZE = 1000;

const NPS_SLIM_COLS =
  "row_key,updated_at,mes,tipo,estado,site,modelo,canal,canal_contato,turno,sag,safra,estado_chamada,supervisor,agente,bp_agente,agente_formatado,semana,data,motivo,d,n,p,q_nps_m";

const FCR_SLIM_COLS =
  "row_key,updated_at,mes,tipo,estado,site,modelo,canal,canal_contato,turno,sag,safra,estado_chamada,supervisor,agente,bp_agente,agente_formatado,semana,data,sim,nao,dur_voz_sum,dur_voz_n,dur_novoz_sum,dur_novoz_n";

const QUARTIS_SLIM_COLS =
  "row_key,updated_at,mes,tipo,bp_agente,agente,agente_formatado,sag,supervisor,estado,site,modelo,canal,safra,estado_chamada,semana,data,corte_qtd,rechamada_qtd,transf_qtd,total_chamadas,q_corte_m,q_rechamada_m,q_transf_m,q_nps_m";

type SyncMetaInfo = {
  versionTag: string;
  deletedCount: number;
  updatedAt: string;
  rowCount: number;
};

function mapCommonRow(raw: Record<string, unknown>) {
  return {
    mes: String(raw["mes"] ?? "N/A"),
    tipo: String(raw["tipo"] ?? "N/A"),
    estado: String(raw["estado"] ?? "N/A"),
    site: String(raw["site"] ?? "N/A"),
    modelo: String(raw["modelo"] ?? "N/A"),
    canal: String(raw["canal"] ?? "N/A"),
    canalContato: String(raw["canal_contato"] ?? raw["canalContato"] ?? "N/A"),
    turno: String(raw["turno"] ?? "N/A"),
    sag: String(raw["sag"] ?? "N/A"),
    safra: String(raw["safra"] ?? "N/A"),
    estadoChamada: String(raw["estado_chamada"] ?? raw["estadoChamada"] ?? "N/A"),
    supervisor: String(raw["supervisor"] ?? "N/A"),
    agente: String(raw["agente"] ?? "N/A"),
    bp_agente: String(raw["bp_agente"] ?? "N/A"),
    agente_formatado: String(raw["agente_formatado"] ?? "N/A"),
    semana: Number(raw["semana"] ?? 1),
    data: String(raw["data"] ?? ""),
  };
}

function mapNpsRows(raw: Record<string, unknown>[]): NpsRow[] {
  return raw.map((r) => ({
    ...mapCommonRow(r),
    motivo: String(r["motivo"] ?? "N/A"),
    d: Number(r["d"] ?? 0),
    n: Number(r["n"] ?? 0),
    p: Number(r["p"] ?? 0),
    q_nps_m: String(r["q_nps_m"] ?? "Q4"),
  }));
}

function mapFcrRows(raw: Record<string, unknown>[]): FcrRow[] {
  return raw.map((r) => ({
    ...mapCommonRow(r),
    sim: Number(r["sim"] ?? 0),
    nao: Number(r["nao"] ?? 0),
    dur_voz_sum: Number(r["dur_voz_sum"] ?? 0),
    dur_voz_n: Number(r["dur_voz_n"] ?? 0),
    dur_novoz_sum: Number(r["dur_novoz_sum"] ?? 0),
    dur_novoz_n: Number(r["dur_novoz_n"] ?? 0),
  }));
}

function mapQuartisRows(raw: Record<string, unknown>[]): QuartisRow[] {
  return raw.map((r) => ({
    ...mapCommonRow(r),
    corte_qtd: Number(r["corte_qtd"] ?? 0),
    rechamada_qtd: Number(r["rechamada_qtd"] ?? 0),
    transf_qtd: Number(r["transf_qtd"] ?? 0),
    total_chamadas: Number(r["total_chamadas"] ?? 0),
    q_corte_m: String(r["q_corte_m"] ?? "Q4"),
    q_rechamada_m: String(r["q_rechamada_m"] ?? "Q4"),
    q_transf_m: String(r["q_transf_m"] ?? "Q4"),
    q_nps_m: String(r["q_nps_m"] ?? "Q4"),
  }));
}

async function fetchSyncMeta(): Promise<Record<string, SyncMetaInfo>> {
  const { data } = await supabase
    .from("painel_sync_meta")
    .select("dataset, version, row_count, deleted_count, updated_at");
  const meta: Record<string, SyncMetaInfo> = {};
  for (const row of data ?? []) {
    meta[row.dataset] = {
      versionTag: `${row.version}:${row.row_count}`,
      deletedCount: Number(row.deleted_count ?? 0),
      updatedAt: String(row.updated_at ?? ""),
      rowCount: Number(row.row_count ?? -1),
    };
  }
  return meta;
}

function toVersionRecord(meta: Record<string, SyncMetaInfo>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(meta)) {
    out[k] = v.versionTag;
  }
  return out;
}

async function fetchByCursor(
  tableOrView: string,
  columns: string,
  updatedSince?: string,
): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  let lastKey = "";

  while (true) {
    let query = supabase
      .from(tableOrView as "nps_records")
      .select(columns)
      .order("row_key", { ascending: true })
      .limit(PAGE_SIZE);

    if (lastKey) {
      query = query.gt("row_key", lastKey);
    }
    if (updatedSince) {
      query = query.gt("updated_at", updatedSince);
    }

    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;

    const batch = data as unknown as Record<string, unknown>[];
    rows.push(...batch);

    const tailKey = String(batch[batch.length - 1]?.["row_key"] ?? "");
    if (batch.length < PAGE_SIZE || !tailKey || tailKey === lastKey) break;
    lastKey = tailKey;
  }

  return rows;
}

// Prioritize `nps_records` because the generated Supabase schema exposes it as
// the canonical table (no `mv_painel_nps_slim`/`vw_painel_nps_slim` views in
// `public`). Slim relations remain as safe fallbacks without repeating 404s.
const NPS_SLIM_RELATIONS = ["nps_records", "mv_painel_nps_slim", "vw_painel_nps_slim"] as const;

let npsSlimRelation: string | null = null;
const unavailableNpsRelations = new Set<string>();

function isRelationNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: unknown; status?: unknown; message?: unknown };
  const code = typeof e.code === "string" ? e.code : "";
  const status = typeof e.status === "number" ? e.status : 0;
  const message = typeof e.message === "string" ? e.message : "";
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    status === 404 ||
    /could not find the table|relation .* does not exist/i.test(message)
  );
}

async function fetchNpsCursor(updatedSince?: string): Promise<Record<string, unknown>[]> {
  if (npsSlimRelation && !unavailableNpsRelations.has(npsSlimRelation)) {
    try {
      return await fetchByCursor(npsSlimRelation, NPS_SLIM_COLS, updatedSince);
    } catch (err) {
      if (isRelationNotFoundError(err)) {
        unavailableNpsRelations.add(npsSlimRelation);
      }
      npsSlimRelation = null;
    }
  }

  let lastError: unknown = null;
  for (const relation of NPS_SLIM_RELATIONS) {
    if (unavailableNpsRelations.has(relation)) continue;
    try {
      const rows = await fetchByCursor(relation, NPS_SLIM_COLS, updatedSince);
      npsSlimRelation = relation;
      return rows;
    } catch (err) {
      if (isRelationNotFoundError(err)) {
        unavailableNpsRelations.add(relation);
      }
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Não foi possível carregar os dados de NPS.");
}

function mergeDeltaRows(
  baseRows: Record<string, unknown>[],
  deltaRows: Record<string, unknown>[],
): Record<string, unknown>[] {
  if (deltaRows.length === 0) return baseRows;
  const byKey = new Map<string, Record<string, unknown>>();
  for (const r of baseRows) {
    const k = String(r["row_key"] ?? "");
    if (k) byKey.set(k, r);
  }
  for (const d of deltaRows) {
    const k = String(d["row_key"] ?? "");
    if (k) byKey.set(k, d);
  }
  return Array.from(byKey.values());
}

function getMaxUpdatedAt(rows: Record<string, unknown>[]): string | undefined {
  let maxIso = "";
  for (const r of rows) {
    const ts = String(r["updated_at"] ?? "");
    if (ts > maxIso) maxIso = ts;
  }
  if (!maxIso) return undefined;
  const ms = Date.parse(maxIso);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

let lastRawCache: {
  nps: Record<string, unknown>[];
  fcr: Record<string, unknown>[];
  quartis: Record<string, unknown>[];
} | null = null;

async function getBaseRawForDelta(
  key: "nps" | "fcr" | "quartis",
  version?: string,
): Promise<Record<string, unknown>[]> {
  if (lastRawCache?.[key]?.length) {
    return lastRawCache[key];
  }
  const cached = await readCachedDataset<Record<string, unknown>[]>(
    key === "nps" ? "npsData" : key === "fcr" ? "fcrData" : "quartisData",
    version,
  );
  if (cached?.length) {
    lastRawCache = {
      nps: key === "nps" ? cached : lastRawCache?.nps ?? [],
      fcr: key === "fcr" ? cached : lastRawCache?.fcr ?? [],
      quartis: key === "quartis" ? cached : lastRawCache?.quartis ?? [],
    };
    return cached;
  }
  return [];
}

export async function loadPainelData(): Promise<PainelDataPayload> {
  try {
    const meta = await fetchSyncMeta();
    const versions = toVersionRecord(meta);

    const optVer = versions["filterOptions"] ?? "v1";
    let filterOptions = await readCachedDataset<FilterOptions>("filterOptions", optVer);
    if (!filterOptions || typeof filterOptions.mes !== "object") {
      const { data: optRow } = await supabase
        .from("painel_filter_options")
        .select("options")
        .eq("id", 1)
        .maybeSingle();

      filterOptions = (optRow?.options as FilterOptions | undefined) ?? EMPTY_FILTER_OPTIONS;
      if (optRow?.options) {
        await writeCachedDataset("filterOptions", optVer, filterOptions);
      }
    }

    const npsVer = versions["npsData"] ?? "v1";
    const fcrVer = versions["fcrData"] ?? "v1";
    const quartisVer = versions["quartisData"] ?? "v1";

    const [cachedNps, cachedFcr, cachedQuartis] = await Promise.all([
      readCachedDataset<Record<string, unknown>[]>("npsData", npsVer),
      readCachedDataset<Record<string, unknown>[]>("fcrData", fcrVer),
      readCachedDataset<Record<string, unknown>[]>("quartisData", quartisVer),
    ]);

    // Reject cache entries whose size no longer matches the server's row_count,
    // which means the entry was written from a partial/stale fetch.
    const matchesRowCount = (rows: Record<string, unknown>[] | null, ds: string) => {
      if (!rows) return false;
      const expected = meta[ds]?.rowCount;
      if (typeof expected !== "number" || expected < 0) return false;
      return rows.length === expected;
    };

    const validCachedNps = matchesRowCount(cachedNps, "npsData") ? cachedNps : null;
    const validCachedFcr = matchesRowCount(cachedFcr, "fcrData") ? cachedFcr : null;
    const validCachedQuartis = matchesRowCount(cachedQuartis, "quartisData") ? cachedQuartis : null;

    const npsRaw = validCachedNps ?? (await fetchNpsCursor());
    if (!validCachedNps && npsRaw.length > 0) await writeCachedDataset("npsData", npsVer, npsRaw);

    const fcrRaw = validCachedFcr ?? (await fetchByCursor("fcr_records", FCR_SLIM_COLS));
    if (!validCachedFcr && fcrRaw.length > 0) await writeCachedDataset("fcrData", fcrVer, fcrRaw);

    const quartisRaw = validCachedQuartis ?? (await fetchByCursor("quartis_records", QUARTIS_SLIM_COLS));
    if (!validCachedQuartis && quartisRaw.length > 0) {
      await writeCachedDataset("quartisData", quartisVer, quartisRaw);
    }

    lastRawCache = { nps: npsRaw, fcr: fcrRaw, quartis: quartisRaw };

    return {
      npsData: mapNpsRows(npsRaw),
      fcrData: mapFcrRows(fcrRaw),
      quartisData: mapQuartisRows(quartisRaw),
      filterOptions,
      versions,
    };
  } catch (err) {
    console.warn("[painel-data] Erro ao carregar dados do Supabase:", err);
    return {
      npsData: [],
      fcrData: [],
      quartisData: [],
      filterOptions: EMPTY_FILTER_OPTIONS,
    };
  }
}

export async function syncPainelDataIncremental(
  current: PainelDataPayload,
): Promise<PainelDataPayload> {
  try {
    const meta = await fetchSyncMeta();
    const versions = toVersionRecord(meta);
    const prevVersions = current.versions ?? {};

    const npsChanged = Boolean(versions["npsData"] && versions["npsData"] !== prevVersions["npsData"]);
    const fcrChanged = Boolean(versions["fcrData"] && versions["fcrData"] !== prevVersions["fcrData"]);
    const quartisChanged = Boolean(
      versions["quartisData"] && versions["quartisData"] !== prevVersions["quartisData"],
    );
    const optChanged = Boolean(
      versions["filterOptions"] && versions["filterOptions"] !== prevVersions["filterOptions"],
    );

    if (!npsChanged && !fcrChanged && !quartisChanged && !optChanged) {
      return current;
    }

    let filterOptions = current.filterOptions;
    if (optChanged) {
      const { data: optRow } = await supabase
        .from("painel_filter_options")
        .select("options")
        .eq("id", 1)
        .maybeSingle();
      if (optRow?.options) {
        filterOptions = optRow.options as FilterOptions;
        await writeCachedDataset("filterOptions", versions["filterOptions"]!, filterOptions);
      }
    }

    let npsData = current.npsData;
    let fcrData = current.fcrData;
    let quartisData = current.quartisData;

    if (npsChanged) {
      const npsSync = await syncDataset({
        cacheKey: "npsData",
        dataset: "npsData",
        version: versions["npsData"]!,
        base: await getBaseRawForDelta("nps", prevVersions["npsData"]),
        deletedCount: meta["npsData"]?.deletedCount ?? 0,
        fetcher: fetchNpsCursor,
        mapper: mapNpsRows,
      });
      if (npsSync !== null) npsData = npsSync;
    }

    if (fcrChanged) {
      const fcrSync = await syncDataset({
        cacheKey: "fcrData",
        dataset: "fcrData",
        version: versions["fcrData"]!,
        base: await getBaseRawForDelta("fcr", prevVersions["fcrData"]),
        deletedCount: meta["fcrData"]?.deletedCount ?? 0,
        fetcher: (since) => fetchByCursor("fcr_records", FCR_SLIM_COLS, since),
        mapper: mapFcrRows,
      });
      if (fcrSync !== null) fcrData = fcrSync;
    }

    if (quartisChanged) {
      const quartisSync = await syncDataset({
        cacheKey: "quartisData",
        dataset: "quartisData",
        version: versions["quartisData"]!,
        base: await getBaseRawForDelta("quartis", prevVersions["quartisData"]),
        deletedCount: meta["quartisData"]?.deletedCount ?? 0,
        fetcher: (since) => fetchByCursor("quartis_records", QUARTIS_SLIM_COLS, since),
        mapper: mapQuartisRows,
      });
      if (quartisSync !== null) quartisData = quartisSync;
    }

    return {
      npsData,
      fcrData,
      quartisData,
      filterOptions,
      versions,
    };
  } catch (err) {
    console.warn("[painel-data] Falha no sync incremental:", err);
    return current;
  }
}

type SyncDatasetOptions<T> = {
  cacheKey: "npsData" | "fcrData" | "quartisData";
  dataset: "npsData" | "fcrData" | "quartisData";
  version: string;
  base: Record<string, unknown>[];
  deletedCount: number;
  fetcher: (updatedSince?: string) => Promise<Record<string, unknown>[]>;
  mapper: (raw: Record<string, unknown>[]) => T[];
};

/**
 * Fetches a dataset delta (or full refetch when deletions occurred) and merges
 * it into the cached base rows. Returns null when there is nothing to apply.
 */
async function syncDataset<T>({
  cacheKey,
  dataset,
  version,
  base,
  deletedCount,
  fetcher,
  mapper,
}: SyncDatasetOptions<T>): Promise<T[] | null> {
  const canDelta = deletedCount === 0 && base.length > 0;
  const sinceIso = canDelta ? getMaxUpdatedAt(base) : undefined;
  const fetched = await fetcher(sinceIso);
  const merged = sinceIso ? mergeDeltaRows(base, fetched) : fetched;
  if (merged.length === 0) return null;

  if (lastRawCache) {
    const nextNps = cacheKey === "npsData" ? merged : lastRawCache.nps;
    const nextFcr = cacheKey === "fcrData" ? merged : lastRawCache.fcr;
    const nextQuartis = cacheKey === "quartisData" ? merged : lastRawCache.quartis;
    lastRawCache = { nps: nextNps, fcr: nextFcr, quartis: nextQuartis };
  }
  await writeCachedDataset(cacheKey, version, merged);
  return mapper(merged);
}