import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import "@lovable.dev/cloud-auth-js/styles.css";

import heroImage from "@/assets/hero-wing-twilight.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { GoogleLogo } from "@/components/brand/GoogleLogo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { isAllowedEmail } from "@/lib/access";
import { safeRedirectPath } from "@/lib/safe-redirect";

type Mode = "signin" | "signup" | "forgot";
const REDIRECT_KEY = "qualidade-latam:after-login";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string; mode?: Mode } => {
    const out: { redirect?: string; mode?: Mode } = {};
    if (typeof search["redirect"] === "string") out.redirect = search["redirect"];
    if (search["mode"] === "signup" || search["mode"] === "forgot") out.mode = search["mode"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Entrar — Qualidade LATAM" },
      { name: "description", content: "Acesse o painel de qualidade LATAM com seu e-mail corporativo Konecta." },
      { property: "og:title", content: "Entrar — Qualidade LATAM" },
      { property: "og:description", content: "Acesso restrito a colaboradores Konecta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const target = () => safeRedirectPath(search.redirect ?? sessionStorage.getItem(REDIRECT_KEY));

  const goToApp = () => {
    const path = target();
    sessionStorage.removeItem(REDIRECT_KEY);
    void navigate({ href: path, replace: true });
  };

  useEffect(() => {
    if (search.redirect) sessionStorage.setItem(REDIRECT_KEY, safeRedirectPath(search.redirect));
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) goToApp();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) goToApp();
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (mode !== "forgot" && mode === "signup" && !isAllowedEmail(cleanEmail)) {
      toast.error("Use seu e-mail corporativo @konecta.com.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        goToApp();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) throw error;
        if (data.session) goToApp();
        else setSentTo(cleanEmail);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSentTo(cleanEmail);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Algo deu errado.";
      toast.error(
        message.includes("Invalid login credentials")
          ? "E-mail ou senha incorretos."
          : message.includes("Email not confirmed")
            ? "Confirme seu e-mail antes de entrar."
            : message,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(provider: "google" | "lovable") {
    sessionStorage.setItem(REDIRECT_KEY, target());
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
      ...(provider === "google" ? { extraParams: { hd: "konecta.com", prompt: "select_account" } } : {}),
    });
    if (result.error) {
      toast.error("Não foi possível entrar. Tente novamente.");
      return;
    }
    if (result.redirected) return;
    goToApp();
  }

  const titles: Record<Mode, { title: string; sub: string; cta: string }> = {
    signin: { title: "Bem-vindo de volta", sub: "Entre para acompanhar os indicadores de qualidade.", cta: "Entrar" },
    signup: { title: "Criar conta", sub: "Cadastre-se com seu e-mail corporativo @konecta.com.", cta: "Criar conta" },
    forgot: { title: "Recuperar senha", sub: "Enviaremos um link para você definir uma nova senha.", cta: "Enviar link" },
  };
  const t = titles[mode];

  return (
    <div className="relative min-h-screen overflow-hidden">
      <img src={heroImage} alt="" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover" />
      <div className="hero-fade absolute inset-0" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6">
        <div className="flex items-center justify-between">
          <Link to="/"><BrandMark /></Link>
          <Link to="/" className="btn-ghost-glass px-3 py-2 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Início
          </Link>
        </div>

        <div className="flex flex-1 items-center py-10">
          <div className="glass-strong w-full max-w-md rounded-3xl p-7 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {sentTo ? (
              <div className="text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary-soft">
                  <MailCheck className="h-6 w-6" />
                </span>
                <h1 className="mt-4 text-2xl font-extrabold text-foreground">Verifique seu e-mail</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Enviamos um link para <span className="font-bold text-foreground">{sentTo}</span>.{" "}
                  {mode === "forgot" ? "Abra-o para definir uma nova senha." : "Confirme o cadastro para acessar o painel."}
                </p>
                <button type="button" onClick={() => { setSentTo(null); setMode("signin"); }} className="btn-ghost-glass mt-6 px-4 py-2 text-xs">
                  Voltar para o login
                </button>
              </div>
            ) : (
              <>
                <span className="eyebrow">Acesso Konecta</span>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">{t.title}</h1>
                <p className="mt-1.5 text-sm text-muted-foreground">{t.sub}</p>

                {mode !== "forgot" && (
                  <div className="mt-6 flex flex-col gap-2.5">
                    <button type="button" onClick={() => void handleOAuth("google")} className="btn-google w-full">
                      <GoogleLogo />
                      <span>Continuar com Google</span>
                    </button>
                    <button type="button" onClick={() => void handleOAuth("lovable")} className="lovable-auth-button w-full">
                      Continuar com Lovable
                    </button>
                    <div className="my-2 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className={mode === "forgot" ? "mt-6 flex flex-col gap-4" : "flex flex-col gap-4"}>
                  <div>
                    <label htmlFor="email" className="field-label">E-mail corporativo</label>
                    <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome.sobrenome@konecta.com" className="field-input !py-2.5 !text-sm" />
                  </div>
                  {mode !== "forgot" && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="password" className="field-label">Senha</label>
                        {mode === "signin" && (
                          <button type="button" onClick={() => setMode("forgot")} className="mb-1.5 text-[11px] font-bold text-primary-soft hover:text-foreground">
                            Esqueci a senha
                          </button>
                        )}
                      </div>
                      <input id="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres" className="field-input !py-2.5 !text-sm" />
                    </div>
                  )}
                  <button type="submit" disabled={busy} className="btn-brand mt-1 h-11 w-full text-sm disabled:opacity-60">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} {t.cta}
                  </button>
                </form>

                <p className="mt-6 text-center text-xs text-muted-foreground">
                  {mode === "signin" ? (
                    <>Ainda não tem conta?{" "}<button type="button" onClick={() => setMode("signup")} className="font-bold text-primary-soft hover:text-foreground">Criar conta</button></>
                  ) : (
                    <>Já tem conta?{" "}<button type="button" onClick={() => setMode("signin")} className="font-bold text-primary-soft hover:text-foreground">Entrar</button></>
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
