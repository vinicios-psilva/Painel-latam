import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, KeyRound, Loader2, LogOut, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { signOutEverywhere } from "@/lib/sign-out";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta — Qualidade LATAM" },
      { name: "description", content: "Gerencie seu acesso ao painel Qualidade LATAM." },
      { property: "og:title", content: "Minha conta — Qualidade LATAM" },
      { property: "og:description", content: "Dados de acesso e segurança da sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ContaPage,
});

function ContaPage() {
  const { user, profile } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const email = user.email ?? "";
  const allowed = isAllowedEmail(email);
  const providers = (user.app_metadata["providers"] as string[] | undefined) ?? [];
  const hasPassword = providers.includes("email");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setCurrent("");
    setNext("");
    toast.success("Senha alterada com sucesso.");
  }

  return (
    <AppShell email={email}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <header className="glass-panel p-6">
          <span className="eyebrow">Minha conta</span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">{email}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
            {allowed ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-success/10 px-3 py-1 text-success">
                <BadgeCheck className="h-3.5 w-3.5" /> Acesso aos dados liberado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-primary">
                <ShieldAlert className="h-3.5 w-3.5" /> Sem acesso aos dados (use um e-mail @konecta.com)
              </span>
            )}
            <span className="rounded-full border border-border bg-secondary px-3 py-1 text-muted-foreground">
              Perfil: {profile?.role ?? "analista"}
            </span>
            <span className="rounded-full border border-border bg-secondary px-3 py-1 text-muted-foreground">
              Entrou com: {providers.length ? providers.join(", ") : "e-mail"}
            </span>
          </div>
        </header>

        {hasPassword && (
          <section className="glass-panel p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-primary-soft">
                <KeyRound className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-foreground">Alterar senha</h2>
            </div>
            <form onSubmit={handlePassword} className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="current" className="field-label">
                  Senha atual
                </label>
                <input
                  id="current"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                  className="field-input !py-2.5 !text-sm"
                />
              </div>
              <div>
                <label htmlFor="next" className="field-label">
                  Nova senha
                </label>
                <input
                  id="next"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                  className="field-input !py-2.5 !text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-brand h-10 px-5 text-xs disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar nova senha
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="glass-panel flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-base font-bold text-foreground">Sair da conta</h2>
            <p className="text-xs text-muted-foreground">Encerra sua sessão neste navegador.</p>
          </div>
          <button
            type="button"
            onClick={() => void signOutEverywhere(queryClient)}
            className="btn-ghost-glass px-4 py-2 text-xs"
          >
            <LogOut className="h-4 w-4 text-primary" /> Sair
          </button>
        </section>
      </div>
    </AppShell>
  );
}