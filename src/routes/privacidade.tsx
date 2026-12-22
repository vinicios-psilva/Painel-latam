import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ArrowLeft, Lock, Database, Users } from "lucide-react";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Qualidade LATAM" },
      {
        name: "description",
        content:
          "Política de Privacidade do painel de indicadores de qualidade da operação LATAM.",
      },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-surface-deep text-foreground px-4 py-10">
      <div className="mx-auto max-w-3xl glass-panel p-6 md:p-10 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <span className="eyebrow inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Conformidade &amp; Transparência
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Política de Privacidade
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Operação LATAM · Atualizada em dezembro de 2026
            </p>
          </div>

          <Link to="/auth" className="btn-ghost-glass px-3.5 py-2 text-xs shrink-0">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar ao login</span>
          </Link>
        </div>

        <section className="flex flex-col gap-2 text-sm leading-relaxed">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Users className="h-4 w-4 text-primary-soft" />
            1. Dados coletados
          </h2>
          <p className="text-muted-foreground">
            Por meio da autenticação via <strong>Google OAuth</strong>, o sistema coleta
            exclusivamente:
          </p>
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">
            <li>Nome completo do usuário;</li>
            <li>E-mail corporativo <strong>@konecta.com</strong>;</li>
            <li>Foto de perfil associada à conta.</li>
          </ul>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Lock className="h-4 w-4 text-primary-soft" />
            2. Finalidade do uso
          </h2>
          <p className="text-muted-foreground">
            Esses dados são utilizados unicamente para <strong>autenticação</strong>,
            identificação do avaliador/analista e <strong>controle de acesso</strong> ao
            painel de indicadores de qualidade da operação LATAM, incluindo auditoria de
            monitorias e permissões por perfil.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Database className="h-4 w-4 text-primary-soft" />
            3. Armazenamento e compartilhamento
          </h2>
          <p className="text-muted-foreground">
            Os dados de perfil e controle de acesso são armazenados em infraestrutura
            configurada para a operação (Supabase / ambiente da aplicação) com controles
            de acesso. <strong>Os dados não são vendidos, alugados ou compartilhados com
            terceiros fora da operação LATAM</strong>, exceto quando exigido por obrigação
            legal ou determinação de autoridade competente.
          </p>
        </section>

        <footer className="border-t border-border pt-4 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <span>Qualidade LATAM · Uso exclusivamente interno.</span>
          <Link to="/auth" className="underline hover:text-foreground">
            Acessar o painel
          </Link>
        </footer>
      </div>
    </main>
  );
}