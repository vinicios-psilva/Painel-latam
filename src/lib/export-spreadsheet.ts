import { toast } from "sonner";

export type SpreadsheetAuditMeta = {
  exportedBy?: string | undefined;
  exportedAt?: string | undefined;
  sourceName?: string | undefined;
};

export function sanitizeSpreadsheetCell(value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function sanitizeSpreadsheetRow(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(row)) {
    sanitized[key] = sanitizeSpreadsheetCell(val);
  }
  return sanitized;
}

export function exportRowsToCsv(
  rows: Record<string, unknown>[],
  baseFilename: string,
  audit?: SpreadsheetAuditMeta,
): void {
  if (!rows.length) {
    toast.warning("Não há registros para exportar com os filtros atuais.");
    return;
  }

  const enrichedRows = rows.map((r) =>
    sanitizeSpreadsheetRow({
      ...r,
      ...(audit?.exportedBy ? { _exportado_por: audit.exportedBy } : {}),
      ...(audit?.exportedAt ? { _exportado_em: audit.exportedAt } : {}),
    }),
  );

  const columns = Array.from(
    new Set(enrichedRows.flatMap((item) => Object.keys(item))),
  );

  const escapeCsvField = (v: unknown): string => {
    const str = v === null || v === undefined ? "" : String(v);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const csvBody = [
    columns.map((col) => escapeCsvField(col)).join(";"),
    ...enrichedRows.map((row) =>
      columns.map((col) => escapeCsvField(row[col])).join(";"),
    ),
  ].join("\r\n");

  const blob = new Blob(["\ufeff" + csvBody], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${baseFilename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function exportRowsToXlsx(
  rows: Record<string, unknown>[],
  baseFilename: string,
  sheetName = "Dados",
  audit?: SpreadsheetAuditMeta,
): Promise<void> {
  if (!rows.length) {
    toast.warning("Não há registros para exportar com os filtros atuais.");
    return;
  }

  const enrichedRows = rows.map((r) =>
    sanitizeSpreadsheetRow({
      ...r,
      ...(audit?.exportedBy ? { _exportado_por: audit.exportedBy } : {}),
      ...(audit?.exportedAt ? { _exportado_em: audit.exportedAt } : {}),
    }),
  );

  try {
    const XLSX = await import("xlsx");
    const worksheet = XLSX.utils.json_to_sheet(enrichedRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31) || "Dados");
    XLSX.writeFile(workbook, `${baseFilename}.xlsx`);
  } catch {
    exportRowsToCsv(rows, baseFilename, audit);
  }
}