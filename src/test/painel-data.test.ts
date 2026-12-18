import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isAllowedEmail } from "@/lib/access";

type ColumnarCol =
  | { name: string; type: "dict"; dict: string[]; values: number[] }
  | { name: string; type: "int"; values: (number | null)[] }
  | { name: string; type: string; values: unknown[] };

type ColumnarTable = {
  n: number;
  cols: ColumnarCol[];
};

function decodeColumnar(table: ColumnarTable): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < table.n; i += 1) {
    const row: Record<string, unknown> = {};
    for (const col of table.cols) {
      if (col.type === "dict" && "dict" in col) {
        const idx = col.values[i] as number;
        row[col.name] = col.dict[idx] ?? null;
      } else {
        row[col.name] = col.values[i] ?? null;
      }
    }
    rows.push(row);
  }
  return rows;
}

const readTable = (name: string) =>
  JSON.parse(
    readFileSync(resolve(__dirname, "../server/painel-data", `${name}.json`), "utf-8"),
  ) as ColumnarTable;

describe("painel data files", () => {
  it("decodes dictionary and integer columns back into row objects", () => {
    const rows = decodeColumnar({
      n: 2,
      cols: [
        { name: "mes", type: "dict", dict: ["ABRIL", "MAIO"], values: [1, 0] },
        { name: "d", type: "int", values: [3, 0] },
      ],
    });
    expect(rows).toEqual([
      { mes: "MAIO", d: 3 },
      { mes: "ABRIL", d: 0 },
    ]);
  });

  it("keeps every NPS record from the original dashboard (76,537)", () => {
    expect(decodeColumnar(readTable("npsData"))).toHaveLength(76537);
  });

  it("keeps every FCR record from the original dashboard (51,803)", () => {
    expect(decodeColumnar(readTable("fcrData"))).toHaveLength(51803);
  });

  it("keeps every quartile record from the original dashboard (8,049)", () => {
    expect(decodeColumnar(readTable("quartisData"))).toHaveLength(8049);
  });
});

describe("dashboard access rule", () => {
  it("allows a confirmed @konecta.com e-mail", () => {
    expect(isAllowedEmail("joao.pavani@konecta.com")).toBe(true);
  });

  it("allows @konecta.com regardless of letter case", () => {
    expect(isAllowedEmail("Maria.Silva@KONECTA.COM")).toBe(true);
  });

  it("rejects e-mails from other domains", () => {
    expect(isAllowedEmail("someone@gmail.com")).toBe(false);
  });

  it("rejects look-alike domains", () => {
    expect(isAllowedEmail("intruso@konecta.com.evil.io")).toBe(false);
    expect(isAllowedEmail("intruso@notkonecta.com")).toBe(false);
  });
});