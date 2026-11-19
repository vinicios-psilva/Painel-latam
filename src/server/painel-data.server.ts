// Server-only: the dashboard records are bundled with the server and never shipped as public files.
import filterOptions from "./painel-data/filterOptions.json?raw";
import npsData from "./painel-data/npsData.json?raw";
import fcrData from "./painel-data/fcrData.json?raw";
import quartisData from "./painel-data/quartisData.json?raw";

export const PAINEL_DATASETS = { filterOptions, npsData, fcrData, quartisData } as const;
export type PainelDatasetName = keyof typeof PAINEL_DATASETS;

export function readPainelDataset(name: PainelDatasetName): string {
  return PAINEL_DATASETS[name];
}
