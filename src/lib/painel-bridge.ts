import type { PainelTab } from "@/lib/painel-tabs";

type LegacyTabWindow = Window & {
  changeTab?: (tab: string) => void;
};

let lastAppliedTab: PainelTab | null = null;

export function setLastAppliedPainelTab(tab: PainelTab | null) {
  lastAppliedTab = tab;
}

export function selectPainelTab(tab: PainelTab) {
  if (lastAppliedTab === tab) return;
  lastAppliedTab = tab;
  (window as LegacyTabWindow).changeTab?.(tab);
}