import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { getPainelDataset } from "@/lib/painel-data.functions";

const PAGE_SIZE = 1000;

async function fetchAllPaginated<T>(
  table: "nps_records" | "fcr_records" | "quartis_records",
): Promise<T[]> {
  const { count, error: countErr } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });

  if (countErr || !count || count === 0) return [];

  const totalPages = Math.ceil(count / PAGE_SIZE);
  const pagePromises = Array.from({ length: totalPages }, (_, pageIdx) => {
    const from = pageIdx * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    return supabase.from(table).select("*").range(from, to);
  });

  const results = await Promise.all(pagePromises);
  const rows: T[] = [];
  for (const res of results) {
    if (res.error) throw res.error;
    if (res.data) rows.push(...(res.data as T[]));
  }
  return rows;
}

async function loadFromLegacyJsonFallback() {
  const [optRes, npsRes, fcrRes, quartisRes] = await Promise.all([
    getPainelDataset({ data: { name: "filterOptions" } }),
    getPainelDataset({ data: { name: "npsData" } }),
    getPainelDataset({ data: { name: "fcrData" } }),
    getPainelDataset({ data: { name: "quartisData" } }),
  ]);

  return {
    filterOptions: JSON.parse(optRes.json) as Record<string, unknown>,
    npsData: JSON.parse(npsRes.json) as Record<string, unknown>[],
    fcrData: JSON.parse(fcrRes.json) as Record<string, unknown>[],
    quartisData: JSON.parse(quartisRes.json) as Record<string, unknown>[],
  };
}

export async function loadPainelData() {
  const { data: userData } = await supabase.auth.getUser();
  const email = userData.user?.email;
  if (!isAllowedEmail(email)) {
    throw new Error("FORBIDDEN_EMAIL_DOMAIN");
  }

  const [optionsRes, rawNps, rawFcr, rawQuartis] = await Promise.all([
    supabase.from("painel_filter_options").select("options").eq("id", 1).maybeSingle(),
    fetchAllPaginated<Record<string, unknown>>("nps_records"),
    fetchAllPaginated<Record<string, unknown>>("fcr_records"),
    fetchAllPaginated<Record<string, unknown>>("quartis_records"),
  ]);

  // Se o banco Supabase ainda estiver vazio (antes da 1ª execução do sync_supabase.py),
  // usa os JSONs locais para manter o painel operacional sem interrupção.
  if (rawNps.length === 0 && rawFcr.length === 0 && rawQuartis.length === 0) {
    return loadFromLegacyJsonFallback();
  }

  const npsData = rawNps.map((r) => ({
    ...r,
    canalContato: r["canal_contato"] ?? "N/A",
    estadoChamada: r["estado_chamada"] ?? "N/A",
  }));

  const fcrData = rawFcr.map((r) => ({
    ...r,
    canalContato: r["canal_contato"] ?? "N/A",
    estadoChamada: r["estado_chamada"] ?? "N/A",
  }));

  const quartisData = rawQuartis.map((r) => ({
    ...r,
    estadoChamada: r["estado_chamada"] ?? "N/A",
  }));

  return {
    filterOptions: (optionsRes.data?.options as Record<string, unknown>) ?? {},
    npsData,
    fcrData,
    quartisData,
  };
}