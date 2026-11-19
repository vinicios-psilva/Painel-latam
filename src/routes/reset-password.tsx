import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import heroImage from "@/assets/hero-wing-twilight.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — Qualidade LATAM" },
      { name: "description", content: "Defina uma nova senha para acessar o painel Qualidade LATAM." },
      { property: "og:title", content: "Nova senha — Qualidade LATAM" },
      { property: "og:description", content: "Redefinição de senha do painel Qualidade LATAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session || isRecovery) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("As senhas não coincidem.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Senha atualizada.");
    void navigate({ to: "/painel", replace: true });
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <img src={heroImage} alt="" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover" />
      <div className="hero-fade absolute inset-0" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6">
        <Link to="/"><BrandMark /></Link>
        <div className="flex flex-1 items-center py-10">
          <div className="glass-strong w-full max-w-md rounded-3xl p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary-soft">
              <KeyRound className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-foreground">Definir nova senha</h1>
            {ready ? (
              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                <div>
                  <label htmlFor="new-password" className="field-label">Nova senha</label>
                  <input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field-input !py-2.5 !text-sm" />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="field-label">Confirmar senha</label>
                  <input id="confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="field-input !py-2.5 !text-sm" />
                </div>
                <button type="submit" disabled={busy} className="btn-brand h-11 w-full text-sm disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar nova senha
                </button>
              </form>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Abra este endereço pelo link enviado ao seu e-mail.{" "}
                <Link to="/auth" search={{ mode: "forgot" }} className="font-bold text-primary-soft">Pedir um novo link</Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
