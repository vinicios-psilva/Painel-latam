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
  { id: "incluir", label: "Incluir / Base" },
  { id: "detratores", label: "Detratores" },
  { id: "analises", label: "Análises" },
  { id: "inadmissiveis", label: "Inadmissíveis" },
];