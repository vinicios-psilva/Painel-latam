export type AnalisesView =
  | "incluir"
  | "detratores"
  | "analises"
  | "inadmissiveis";

export type AnalisesViewOption = {
  id: AnalisesView;
  label: string;
};

export const ANALISES_VIEWS: AnalisesViewOption[] = [
  { id: "incluir", label: "Incluir" },
  { id: "detratores", label: "Detratores" },
  { id: "analises", label: "Base" },
  { id: "inadmissiveis", label: "Inadmissíveis" },
];