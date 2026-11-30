import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { AppShell } from "@/components/app/AppShell";
import { PainelDashboard, selectPainelTab } from "@/components/painel/PainelDashboard";
import { isPainelTab, type PainelTab } from "@/lib/painel-tabs";

export const Route = createFileRoute("/_authenticated/painel")({
  validateSearch: (search: Record<string, unknown>): { tab?: PainelTab } =>
    isPainelTab(search["tab"]) ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "Painel de indicadores — Qualidade LATAM" },
      {
        name: "description",
        content: "NPS, FCR, Corte, Rechamada, Transferência e Shortcall por SAG, supervisor e agente.",
      },
      { property: "og:title", content: "Painel de indicadores — Qualidade LATAM" },
      {
        property: "og:description",
        content: "Indicadores de qualidade de atendimento LATAM com filtros, drill-down e comparativos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PainelPage,
});

function PainelPage() {
  const { user } = Route.useRouteContext();
  const { tab } = Route.useSearch();
  const navigate = useNavigate({ from: "/painel" });
  const [activeTab, setActiveTab] = useState<PainelTab>(tab ?? "NPS");

  useEffect(() => {
    const nextTab = tab ?? "NPS";
    setActiveTab(nextTab);
    selectPainelTab(nextTab);
  }, [tab]);

  const handleTabChange = useCallback(
    (next: PainelTab) => {
      setActiveTab(next);
      selectPainelTab(next);
      void navigate({ search: next === "NPS" ? {} : { tab: next }, replace: true });
    },
    [navigate],
  );

  return (
    <AppShell email={user.email ?? ""} activeTab={activeTab} onSelectTab={handleTabChange}>
      <PainelDashboard initialTab={tab} onTabChange={handleTabChange} />
    </AppShell>
  );
}