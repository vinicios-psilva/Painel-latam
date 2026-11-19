export const PAINEL_TABS = ["NPS", "FCR", "Corte", "Rechamada", "Transferencia", "Shortcall"] as const;
export type PainelTab = (typeof PAINEL_TABS)[number];

export const PAINEL_TAB_LABELS: Record<PainelTab, { label: string; hint: string }> = {
  NPS: { label: "NPS", hint: "Satisfação do cliente" },
  FCR: { label: "FCR", hint: "Resolução no 1º contato" },
  Corte: { label: "Corte", hint: "Chamadas interrompidas" },
  Rechamada: { label: "Rechamada", hint: "Clientes que voltaram" },
  Transferencia: { label: "Transferência", hint: "Contatos transferidos" },
  Shortcall: { label: "Shortcall", hint: "Chamadas curtas" },
};

export function isPainelTab(value: unknown): value is PainelTab {
  return typeof value === "string" && (PAINEL_TABS as readonly string[]).includes(value);
}
