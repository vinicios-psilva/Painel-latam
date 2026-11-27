import { supabase } from "@/integrations/supabase/client";
import { readCachedDataset, writeCachedDataset } from "@/lib/painel-cache";
import fcrFallback from "@/server/painel-data/fcrData.json";
import filterOptionsFallback from "@/server/painel-data/filterOptions.json";
import npsFallback from "@/server/painel-data/npsData.json";
import quartisFallback from "@/server/painel-data/quartisData.json";

export type NpsRecord = {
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

export type FcrRecord = {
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

export type QuartisRecord = {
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

export type PainelDataBundle = {
  npsData: NpsRecord[];
  fcrData: FcrRecord[];
  quartisData: QuartisRecord[];
  filterOptions: FilterOptions;
};

const PAGE_SIZE = 5000;

const NPS_SLIM_COLS =
  "mes,tipo,estado,site,modelo,canal,canal_contato,turno,sag,safra,estado_chamada,supervisor,agente,bp_agente,agente_formatado,semana,data,motivo,d,n,p,q_nps_m";

const FCR_SLIM_COLS =
  "mes,tipo,estado,site,modelo,canal,canal_contato,turno,sag,safra,estado_chamada,supervisor,agente,bp_agente,agente_formatado,semana,data,sim,nao,dur_voz_sum,dur_voz_n,dur_novoz_sum,dur_novoz_n";

const QUARTIS_SLIM_COLS =
  "mes,tipo,bp_agente,agente,agente_formatado,sag,supervisor,estado,site,modelo,canal,safra,estado_chamada,semana,data,corte_qtd,rechamada_qtd,transf_qtd,total_chamadas,q_corte_m,q_rechamada_m,q_transf_m,q_nps_m";

async function fetchSyncVersions(): Promise<Record<string, string>> {
  const { data } = await supabase.from("painel_sync_meta").select("dataset, version, row_count");
  const versions: Record<string, string> = {};
  for (const row of data ?? []) {
    versions[row.dataset] = `${row.version}:${row.row_count}`;
  }
  return versions;
}

async function fetchTableSlice<T>(
  tableOrView: string,
  columns: string,
  mesFilter?: string,
): Promise<T[]> {
  const rows: T[] = [];
  let from = 0;

  while (true) {
    let query = supabase
      .from(tableOrView as "nps_records")
      .select(columns)
      .range(from, from + PAGE_SIZE - 1);

    if (mesFilter) {
      query = query.eq("mes", mesFilter);
    }

    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;

    rows.push(...(data as unknown as T[]));
    if (data.length < PAGE_SIZE) break;
    from += data.length;
  }

  return rows;
}

async function fetchPartitionedByMonth<T>(
  tableOrView: string,
  columns: string,
  meses: string[],
): Promise<T[]> {
  if (!meses || meses.length === 0) {
    return fetchTableSlice<T>(tableOrView, columns);
  }
  // Busca até 4 meses simultaneamente para saturar banda sem estourar pool do PostgREST
  const results: T[] = [];
  const concurrency = 4;
  for (let i = 0; i < meses.length; i += concurrency) {
    const chunk = meses.slice(i, i + concurrency);
    const chunkPages = await Promise.all(
      chunk.map((m) => fetchTableSlice<T>(tableOrView, columns, m)),
    );
    for (const page of chunkPages) {
      results.push(...page);
    }
  }
  return results;
}

export async function loadPainelDataBundle(): Promise<PainelDataBundle> {
  try {
    const versions = await fetchSyncVersions();

    // 1. Filter Options (com cache versionado)
    const optVer = versions["filterOptions"] ?? "v1";
    let filterOptions = await readCachedDataset<FilterOptions>("filterOptions", optVer);
    if (!filterOptions) {
      const { data: optRow } = await supabase
        .from("painel_filter_options")
        .select("options")
        .eq("id", 1)
        .maybeSingle();

      filterOptions =
        (optRow?.options as FilterOptions | undefined) ??
        (filterOptionsFallback as unknown as FilterOptions);

      if (optRow?.options) {
        await writeCachedDataset("filterOptions", optVer, filterOptions);
      }
    }

    const mesesAtivos = filterOptions.mes ?? [];

    // 2. NPS (lê da View enxuta vw_painel_nps_slim + Cache IndexedDB)
    const npsVer = versions["npsData"] ?? "v1";
    let npsRaw = await readCachedDataset<Record<string, unknown>[]>("npsData", npsVer);
    if (!npsRaw) {
      try {
        npsRaw = await fetchPartitionedByMonth<Record<string, unknown>>(
          "vw_painel_nps_slim",
          NPS_SLIM_COLS,
          mesesAtivos,
        );
      } catch {
        // Fallback automático para a tabela principal caso a View ainda não tenha sido criada
        npsRaw = await fetchPartitionedByMonth<Record<string, unknown>>(
          "nps_records",
          NPS_SLIM_COLS,
          mesesAtivos,
        );
      }
      if (npsRaw.length > 0) {
        await writeCachedDataset("npsData", npsVer, npsRaw);
      }
    }

    // 3. FCR e Quartis em paralelo + Cache IndexedDB
    const fcrVer = versions["fcrData"] ?? "v1";
    const quartisVer = versions["quartisData"] ?? "v1";

    const [cachedFcr, cachedQuartis] = await Promise.all([
      readCachedDataset<Record<string, unknown>[]>("fcrData", fcrVer),
      readCachedDataset<Record<string, unknown>[]>("quartisData", quartisVer),
    ]);

    const [fcrRaw, quartisRaw] = await Promise.all([
      cachedFcr
        ? Promise.resolve(cachedFcr)
        : fetchPartitionedByMonth<Record<string, unknown>>(
            "fcr_records",
            FCR_SLIM_COLS,
            mesesAtivos,
          ).then(async (rows) => {
            if (rows.length > 0) await writeCachedDataset("fcrData", fcrVer, rows);
            return rows;
          }),
      cachedQuartis
        ? Promise.resolve(cachedQuartis)
        : fetchTableSlice<Record<string, unknown>>("quartis_records", QUARTIS_SLIM_COLS).then(
            async (rows) => {
              if (rows.length > 0) await writeCachedDataset("quartisData", quartisVer, rows);
              return rows;
            },
          ),
    ]);

    const npsData: NpsRecord[] =
      npsRaw.length > 0
        ? npsRaw.map((r) => ({
            mes: String(r["mes"] ?? "N/A"),
            tipo: String(r["tipo"] ?? "N/A"),
            estado: String(r["estado"] ?? "N/A"),
            site: String(r["site"] ?? "N/A"),
            modelo: String(r["modelo"] ?? "N/A"),
            canal: String(r["canal"] ?? "N/A"),
            canalContato: String(r["canal_contato"] ?? "N/A"),
            turno: String(r["turno"] ?? "N/A"),
            sag: String(r["sag"] ?? "N/A"),
            safra: String(r["safra"] ?? "N/A"),
            estadoChamada: String(r["estado_chamada"] ?? "N/A"),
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
          }))
        : (npsFallback as unknown as NpsRecord[]);

    const fcrData: FcrRecord[] =
      fcrRaw.length > 0
        ? fcrRaw.map((r) => ({
            mes: String(r["mes"] ?? "N/A"),
            tipo: String(r["tipo"] ?? "N/A"),
            estado: String(r["estado"] ?? "N/A"),
            site: String(r["site"] ?? "N/A"),
            modelo: String(r["modelo"] ?? "N/A"),
            canal: String(r["canal"] ?? "N/A"),
            canalContato: String(r["canal_contato"] ?? "N/A"),
            turno: String(r["turno"] ?? "N/A"),
            sag: String(r["sag"] ?? "N/A"),
            safra: String(r["safra"] ?? "N/A"),
            estadoChamada: String(r["estado_chamada"] ?? "N/A"),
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
          }))
        : (fcrFallback as unknown as FcrRecord[]);

    const quartisData: QuartisRecord[] =
      quartisRaw.length > 0
        ? quartisRaw.map((r) => ({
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
            estadoChamada: String(r["estado_chamada"] ?? "N/A"),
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
          }))
        : (quartisFallback as unknown as QuartisRecord[]);

    return {
      npsData,
      fcrData,
      quartisData,
      filterOptions,
    };
  } catch (err) {
    console.warn("[painel-data] Usando fallback local devido a erro na consulta:", err);
    return {
      npsData: npsFallback as unknown as NpsRecord[],
      fcrData: fcrFallback as unknown as FcrRecord[],
      quartisData: quartisFallback as unknown as QuartisRecord[],
      filterOptions: filterOptionsFallback as unknown as FilterOptions,
    };
  }
}