import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BrainCircuit,
  FileSpreadsheet,
  GitCompareArrows,
  Layers,
  LockKeyhole,
  SlidersHorizontal,
} from "lucide-react";

import heroImage from "@/assets/hero-wing-twilight.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { PAINEL_TABS, PAINEL_TAB_LABELS } from "@/lib/painel-tabs";
import { PublicFooter } from "@/components/app/PublicFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Qualidade LATAM — Painel de qualidade de atendimento" },
      {
        name: "description",
        content:
          "Acompanhe NPS, FCR, Corte, Rechamada, Transferência e Shortcall da operação LATAM por SAG, supervisor e agente.",
      },
      { property: "og:title", content: "Qualidade LATAM — Painel de qualidade de atendimento" },
      {
        property: "og:description",
        content:
          "Indicadores de qualidade da operação LATAM em um só lugar, com filtros, drill-down e insights.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Layers,
    title: "Drill-down em 3 níveis",
    text: "Da SAG ao supervisor e ao agente, com quartis por KPI em cascata.",
  },
  {
    icon: SlidersHorizontal,
    title: "Filtros completos",
    text: "Mês, semana, site, estado, modelo, canal, turno, safra e mais.",
  },
  {
    icon: BrainCircuit,
    title: "Hub de insights",
    text: "Leituras automáticas de motivos, destaques e pontos de atenção.",
  },
  {
    icon: GitCompareArrows,
    title: "Comparativos",
    text: "Compare períodos, equipes e a evolução de cada agente mês a mês.",
  },
  {
    icon: FileSpreadsheet,
    title: "Exportação",
    text: "Leve a visão atual ou a base filtrada para Excel, CSV ou PDF.",
  },
  {
    icon: LockKeyhole,
    title: "Acesso protegido",
    text: "Somente colaboradores com e-mail @konecta.com veem os dados.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen pb-16">
      <section className="relative overflow-hidden">
        <img
          src={heroImage}
          alt="Asa de avião sobre as nuvens ao entardecer"
          width={1920}
          height={1088}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="hero-fade absolute inset-0" />

        <nav className="relative z-10 flex w-full items-center justify-between gap-4 px-4 py-6 sm:px-8">
          <Link
            to="/"
            className="rounded-2xl border border-border/80 bg-card/75 px-3.5 py-2 backdrop-blur-xl transition-transform duration-200 hover:scale-[1.02]"
          >
            <BrandMark size="lg" />
          </Link>

          <Link to="/auth" className="btn-ghost-glass px-5 py-2.5 text-xs font-bold">
            Entrar
          </Link>
        </nav>

        <div className="relative z-10 mx-auto max-w-6xl px-5">
          <div className="max-w-2xl pb-24 pt-10 md:pb-32 md:pt-16">
            <span className="eyebrow inline-block">Konecta · Operação LATAM</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground md:text-6xl">
              A qualidade de cada atendimento,{" "}
              <span className="text-primary-soft">em pleno voo.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
              Um painel único para acompanhar os indicadores da operação LATAM — do resultado geral até
              cada agente.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" className="btn-brand h-12 px-6 text-sm">
                Entrar <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-20 mx-auto -mt-12 max-w-6xl px-5">
        <div className="glass-panel grid grid-cols-2 gap-px overflow-hidden !p-0 sm:grid-cols-3 lg:grid-cols-6">
          {PAINEL_TABS.map((tab) => (
            <Link
              key={tab}
              to="/painel"
              search={{ tab }}
              className="group flex flex-col gap-1 p-5 transition-colors hover:bg-surface-hover"
            >
              <span className="font-display text-lg font-extrabold text-foreground transition-colors group-hover:text-primary-soft">
                {PAINEL_TAB_LABELS[tab].label}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {PAINEL_TAB_LABELS[tab].hint}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-20">
        <div className="max-w-xl">
          <span className="eyebrow">Recursos</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
            Tudo o que a gestão de qualidade precisa
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="glass-panel p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-indigo/40"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-primary-soft">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-foreground">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <PublicFooter/>
    </div>
  );
}