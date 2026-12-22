import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Database, Lock, ShieldCheck, UserCheck } from "lucide-react";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Qualidade LATAM" },
      {
        name: "description",
        content:
          "Informações sobre coleta, finalidade e proteção de dados no painel de qualidade LATAM.",
      },
      { property: "og:title", content: "Política de Privacidade — Qualidade LATAM" },
      {
        property: "og:description",
        content:
          "Autenticação e controle de acesso ao painel de indicadores de qualidade da operação LATAM.",
      },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-surface-deep px-4 py-10 text-foreground">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <header className="glass-panel flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <span className="eyebrow flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Transparência · Operação LATAM
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Política de Privacidade
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Página pública informativa do painel de indicadores de qualidade LATAM.
            </p>
          </div>

          <Link to="/auth" className="btn-ghost-glass shrink-0 px-4 py-2.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar ao login</span>
          </Link>
        </header>

        <section className="glass-panel flex flex-col gap-3 p-6 text-sm leading-relaxed">
          <div className="flex items-center gap-2 text-base font-bold">
            <UserCheck className="h-4 w-4 text-primary" />
            <h2>1. Dados coletados</h2>
          </div>
          <p className="text-muted-foreground">
            Ao realizar a autenticação via Google OAuth, o sistema coleta exclusivamente os
            seguintes dados básicos da conta:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            <li>Nome completo exibido no perfil.</li>
            <li>E-mail corporativo @konecta.com.</li>
            <li>Foto de perfil associada à conta Google.</li>
          </ul>
        </section>

        <section className="glass-panel flex flex-col gap-3 p-6 text-sm leading-relaxed">
          <div className="flex items-center gap-2 text-base font-bold">
            <Lock className="h-4 w-4 text-primary" />
            <h2>2. Finalidade do uso</h2>
          </div>
          <p className="text-muted-foreground">
            Essas informações são utilizadas estritamente para autenticação, validação de domínio
            corporativo e controle de acesso (perfis, permissões e auditoria interna) ao painel de
            indicadores de qualidade da operação LATAM.
          </p>
        </section>

        <section className="glass-panel flex flex-col gap-3 p-6 text-sm leading-relaxed">
          <div className="flex items-center gap-2 text-base font-bold">
            <Database className="h-4 w-4 text-primary" />
            <h2>3. Armazenamento e compartilhamento</h2>
          </div>
          <p className="text-muted-foreground">
            Os dados de conta e sessão são armazenados na infraestrutura configurada para a
            aplicação (incluindo autenticação e banco gerenciado) apenas enquanto necessários para
            a operação. Os dados <strong>não são vendidos</strong> nem compartilhados com terceiros
            fora da operação LATAM, exceto quando exigido por obrigação legal ou controle de
            segurança da própria infraestrutura.
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
          <span>Qualidade LATAM · Uso interno operacional</span>
          <Link to="/painel" className="underline hover:text-foreground">
            Acessar painel (requer login)
          </Link>
        </footer>
      </div>
    </main>
  );
}