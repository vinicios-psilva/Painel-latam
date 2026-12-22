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
};

function mapNpsRows(raw: Record<string, unknown>[]): NpsRow[] {
  return raw.map((r) => ({
    mes: String(r["mes"] ?? "N/A"),
    tipo: String(r["tipo"] ?? "N/A"),
    estado: String(r["estado"] ?? "N/A"),
    site: String(r["site"] ?? "N/A"),
    modelo: String(r["modelo"] ?? "N/A"),
    canal: String(r["canal"] ?? "N/A"),
    canalContato: String(r["canal_contato"] ?? r["canalContato"] ?? "N/A"),
    turno: String(r["turno"] ?? "N/A"),
    sag: String(r["sag"] ?? "N/A"),
    safra: String(r["safra"] ?? "N/A"),
    estadoChamada: String(r["estado_chamada"] ?? r["estadoChamada"] ?? "N/A"),
    supervisor: String(r["supervisor"] ?? "N/A"),
    agente: String(r["agente"] ?? "N/A"),
    bp_agente: String(r["bp_agente"] ?? "N/A"),
    agente_formatado: String(r["agente_formatado"] ?? "N/A"),
    semana: Number(r["semana"] ?? 1),
    data: String(r["data"] ?? ""),
    motivo: String(r["motivo"] ?? "N/A"),
    d: Number(r["d"] ?? 0),
    n: Number(r["n"] ?? 0),
    p: Number(r["p"] ?? 0),
    q_nps_m: String(r["q_nps_m"] ?? "Q4"),
  }));
}

function mapFcrRows(raw: Record<string, unknown>[]): FcrRow[] {
  return raw.map((r) => ({
    mes: String(r["mes"] ?? "N/A"),
    tipo: String(r["tipo"] ?? "N/A"),
    estado: String(r["estado"] ?? "N/A"),
    site: String(r["site"] ?? "N/A"),
    modelo: String(r["modelo"] ?? "N/A"),
    canal: String(r["canal"] ?? "N/A"),
    canalContato: String(r["canal_contato"] ?? r["canalContato"] ?? "N/A"),
    turno: String(r["turno"] ?? "N/A"),
    sag: String(r["sag"] ?? "N/A"),
    safra: String(r["safra"] ?? "N/A"),
    estadoChamada: String(r["estado_chamada"] ?? r["estadoChamada"] ?? "N/A"),
    supervisor: String(r["supervisor"] ?? "N/A"),
    agente: String(r["agente"] ?? "N/A"),
    bp_agente: String(r["bp_agente"] ?? "N/A"),
    agente_formatado: String(r["agente_formatado"] ?? "N/A"),
    semana: Number(r["semana"] ?? 1),
    data: String(r["data"] ?? ""),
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
    mes: String(r["mes"] ?? "N/A"),
    tipo: String(r["tipo"] ?? "N/A"),
    bp_agente: String(r["bp_agente"] ?? "N/A"),
    agente: String(r["agente"] ?? "N/A"),
    agente_formatado: String(r["agente_formatado"] ?? "N/A"),
    sag: String(r["sag"] ?? "N/A"),
    supervisor: String(r["supervisor"] ?? "N/A"),
    estado: String(r["estado"] ?? "N/A"),
    site: String(r["site"] ?? "N/A"),
    modelo: String(r["modelo"] ?? "N/A"),
    canal: String(r["canal"] ?? "N/A"),
    safra: String(r["safra"] ?? "N/A"),
    estadoChamada: String(r["estado_chamada"] ?? r["estadoChamada"] ?? "N/A"),
    semana: Number(r["semana"] ?? 1),
    data: String(r["data"] ?? ""),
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

let npsSlimViewSupported: boolean | null = null;

async function fetchNpsCursor(updatedSince?: string): Promise<Record<string, unknown>[]> {
  if (npsSlimViewSupported !== false) {
    try {
      const rows = await fetchByCursor("vw_painel_nps_slim", NPS_SLIM_COLS, updatedSince);
      npsSlimViewSupported = true;
      return rows;
    } catch {
      npsSlimViewSupported = false;
    }
  }
  return await fetchByCursor("nps_records", NPS_SLIM_COLS, updatedSince);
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
    if (!filterOptions) {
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

    const npsRaw = cachedNps ?? (await fetchNpsCursor());
    if (!cachedNps && npsRaw.length > 0) await writeCachedDataset("npsData", npsVer, npsRaw);

    const fcrRaw = cachedFcr ?? (await fetchByCursor("fcr_records", FCR_SLIM_COLS));
    if (!cachedFcr && fcrRaw.length > 0) await writeCachedDataset("fcrData", fcrVer, fcrRaw);

    const quartisRaw = cachedQuartis ?? (await fetchByCursor("quartis_records", QUARTIS_SLIM_COLS));
    if (!cachedQuartis && quartisRaw.length > 0) {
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
    if (npsChanged) {
      const baseNps = await getBaseRawForDelta("nps", prevVersions["npsData"]);
      const canDelta = (meta["npsData"]?.deletedCount ?? 0) === 0 && baseNps.length > 0;
      const sinceIso = canDelta ? getMaxUpdatedAt(baseNps) : undefined;
      const fetched = await fetchNpsCursor(sinceIso);
      const merged = sinceIso ? mergeDeltaRows(baseNps, fetched) : fetched;
      if (merged.length > 0) {
        if (lastRawCache) lastRawCache.nps = merged;
        await writeCachedDataset("npsData", versions["npsData"]!, merged);
        npsData = mapNpsRows(merged);
      }
    }

    let fcrData = current.fcrData;
    if (fcrChanged) {
      const baseFcr = await getBaseRawForDelta("fcr", prevVersions["fcrData"]);
      const canDelta = (meta["fcrData"]?.deletedCount ?? 0) === 0 && baseFcr.length > 0;
      const sinceIso = canDelta ? getMaxUpdatedAt(baseFcr) : undefined;
      const fetched = await fetchByCursor("fcr_records", FCR_SLIM_COLS, sinceIso);
      const merged = sinceIso ? mergeDeltaRows(baseFcr, fetched) : fetched;
      if (merged.length > 0) {
        if (lastRawCache) lastRawCache.fcr = merged;
        await writeCachedDataset("fcrData", versions["fcrData"]!, merged);
        fcrData = mapFcrRows(merged);
      }
    }

    let quartisData = current.quartisData;
    if (quartisChanged) {
      const baseQuartis = await getBaseRawForDelta("quartis", prevVersions["quartisData"]);
      const canDelta = (meta["quartisData"]?.deletedCount ?? 0) === 0 && baseQuartis.length > 0;
      const sinceIso = canDelta ? getMaxUpdatedAt(baseQuartis) : undefined;
      const fetched = await fetchByCursor("quartis_records", QUARTIS_SLIM_COLS, sinceIso);
      const merged = sinceIso ? mergeDeltaRows(baseQuartis, fetched) : fetched;
      if (merged.length > 0) {
        if (lastRawCache) lastRawCache.quartis = merged;
        await writeCachedDataset("quartisData", versions["quartisData"]!, merged);
        quartisData = mapQuartisRows(merged);
      }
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