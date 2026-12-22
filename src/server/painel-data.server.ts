// Server-only: datasets are served from Supabase; static ?raw bundles are omitted to reduce build/SSR memory.
export const PAINEL_DATASETS = {
  filterOptions: "{}",
  npsData: "[]",
  fcrData: "[]",
  quartisData: "[]",
} as const;

export type PainelDatasetName = keyof typeof PAINEL_DATASETS;

export function readPainelDataset(name: PainelDatasetName): string {
  return PAINEL_DATASETS[name];
}