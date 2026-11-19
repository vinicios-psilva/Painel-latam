// Loads the dashboard records (compact column files served only to signed-in staff) and
// turns them back into the row objects the dashboard engine expects.

export type ColumnarColumn =
  | { name: string; type: "int"; values: number[] }
  | { name: string; type: "dict"; dict: string[]; values: number[] };

export type ColumnarTable = { n: number; cols: ColumnarColumn[] };

export type PainelRow = Record<string, string | number>;

export type PainelData = {
  filterOptions: Record<string, Array<string | number>>;
  npsData: PainelRow[];
  fcrData: PainelRow[];
  quartisData: PainelRow[];
};

export function decodeColumnar(table: ColumnarTable): PainelRow[] {
  const rows: PainelRow[] = new Array(table.n);
  for (let i = 0; i < table.n; i++) rows[i] = {};
  for (const col of table.cols) {
    if (col.values.length !== table.n) {
      throw new Error(`Column ${col.name} has ${col.values.length} values, expected ${table.n}`);
    }
    for (let i = 0; i < table.n; i++) {
      const raw = col.values[i] as number;
      const value = col.type === "dict" ? (col.dict[raw] as string) : raw;
      (rows[i] as PainelRow)[col.name] = value;
    }
  }
  return rows;
}

export async function loadPainelData(): Promise<PainelData> {
  const { getPainelDataset } = await import("@/lib/painel-data.functions");
  const fetchSet = async <T,>(name: "filterOptions" | "npsData" | "fcrData" | "quartisData") =>
    JSON.parse((await getPainelDataset({ data: { name } })).json) as T;
  const [filterOptions, nps, fcr, quartis] = await Promise.all([
    fetchSet<PainelData["filterOptions"]>("filterOptions"),
    fetchSet<ColumnarTable>("npsData"),
    fetchSet<ColumnarTable>("fcrData"),
    fetchSet<ColumnarTable>("quartisData"),
  ]);
  return {
    filterOptions,
    npsData: decodeColumnar(nps),
    fcrData: decodeColumnar(fcr),
    quartisData: decodeColumnar(quartis),
  };
}
