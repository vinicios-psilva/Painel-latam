import { useEffect, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import heroWingTwilight from "@/assets/hero-wing-twilight.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { cn } from "@/lib/utils";

type AuthSearch = {
  redirect?: string | undefined;
  error?: string | undefined;
};

// Fotografias reais de aeronaves da frota LATAM Airlines (Wikimedia Commons + fallback local)
const LATAM_FLEET_SLIDES: string[] = [
  heroWingTwilight,
  "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/LATAM_Airlines_Boeing_787-9_CC-BGG_at_Frankfurt_Airport.jpg/1920px-LATAM_Airlines_Boeing_787-9_CC-BGG_at_Frankfurt_Airport.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/LATAM_Airlines_Boeing_787-9_Dreamliner_CC-BGJ_%2827564702813%29.jpg/1920px-LATAM_Airlines_Boeing_787-9_Dreamliner_CC-BGJ_%2827564702813%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/LATAM_Airlines_Brasil_Airbus_A350-941_PR-XTD_%2849623640156%29.jpg/1920px-LATAM_Airlines_Brasil_Airbus_A350-941_PR-XTD_%2849623640156%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/LATAM_Airlines_Boeing_777-32W%28ER%29_PT-MUD_%2848889485191%29.jpg/1920px-LATAM_Airlines_Boeing_777-32W%28ER%29_PT-MUD_%2848889485191%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/LATAM_Airlines_Airbus_A320-214_CC-BAZ_%2849059753827%29.jpg/1920px-LATAM_Airlines_Airbus_A320-214_CC-BAZ_%2849059753827%29.jpg",
];

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    error: typeof search["error"] === "string" ? search["error"] : undefined,
  }),
  beforeLoad: async ({ search }) => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getUser();
    if (data.user && isAllowedEmail(data.user.email)) {
      throw redirect({ to: search.redirect || "/painel" });
    }
  },
  component: AuthPage,
});

function AuthPage() {
  const { redirect: redirectTo, error: queryError } = Route.useSearch();
  const [activeSlide, setActiveSlide] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(
    queryError === "domain"
      ? "Acesso restrito: utilize seu e-mail corporativo @konecta.com."
      : null,
  );

  // Alterna silenciosamente as imagens da frota LATAM a cada 6 segundos
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % LATAM_FLEET_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(interval);
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setLoadingGoogle(true);

    const targetPath = redirectTo && redirectTo.startsWith("/") ? redirectTo : "/painel";
    const callbackUrl = `${window.location.origin}${targetPath}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl,
        queryParams: {
          hd: "konecta.com",
          prompt: "select_account",
        },
      },
    });

    if (error) {
      setAuthError(error.message);
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden px-4 py-6 sm:px-8">
      {/* Carrossel Exclusivo LATAM Airlines ao Fundo */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {LATAM_FLEET_SLIDES.map((src, index) => {
          const isCurrent = index === activeSlide;
          const resolvedSrc = failedSlides[index] ? heroWingTwilight : src;

          return (
            <div
              key={`${index}-${src}`}
              className={cn(
                "absolute inset-0 transition-opacity duration-1000 ease-out",
                isCurrent ? "opacity-100" : "opacity-0",
              )}
            >
              <img
                src={resolvedSrc}
                alt=""
                onError={() =>
                  setFailedSlides((prev) => ({
                    ...prev,
                    [index]: true,
                  }))
                }
                className={cn(
                  "h-full w-full object-cover object-center transition-transform duration-[7000ms] ease-linear",
                  isCurrent ? "scale-105" : "scale-100",
                )}
              />
            </div>
          );
        })}

        {/* Degradê reduzido para dar destaque às aeronaves da LATAM e ao cartão central */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(850px 520px at 85% 15%, oklch(0.606 0.235 15.8 / 0.14), transparent 60%), linear-gradient(180deg, rgba(10, 12, 34, 0.28) 0%, rgba(10, 12, 34, 0.20) 50%, rgba(10, 12, 34, 0.36) 100%)",
          }}
        />
      </div>

      {/* Cabeçalho Superior: Marca em Destaque com Sombra para Legibilidade sobre Fundo Claro/Escuro */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <Link
          to="/"
          className="rounded-2xl bg-slate-950/25 px-3.5 py-2 backdrop-blur-md transition-transform hover:scale-[1.02] [text-shadow:0_2px_10px_rgba(0,0,0,0.65)]"
        >
          <BrandMark size="lg" />
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-slate-950/35 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-all hover:bg-slate-950/55 [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Início</span>
        </Link>
      </header>

      {/* Cartão Centralizado Transparente (Glassmorfismo Translúcido) */}
      <main className="relative z-10 my-auto flex w-full flex-1 items-center justify-center py-6">
        <div className="w-full max-w-[430px] rounded-3xl border border-white/25 bg-slate-950/30 p-8 text-center shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl sm:p-10">
          <span className="eyebrow inline-block [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
            Acesso Corporativo
          </span>

          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.75)]">
            Login
          </h1>

          <p className="mt-2.5 text-xs font-medium leading-relaxed text-white/95 sm:text-sm [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
            Entre com sua conta Google corporativa para acompanhar os indicadores de qualidade.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-destructive/50 bg-destructive/30 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md [text-shadow:0_1px_4px_rgba(0,0,0,0.7)]"
            >
              {authError}
            </div>
          )}

          {/* Único botão de autenticação: Google */}
          <div className="mt-8">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loadingGoogle}
              className="btn-google h-12 w-full rounded-xl text-sm font-semibold shadow-2xl transition-all hover:scale-[1.015] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleGlyph />
              <span>{loadingGoogle ? "Conectando ao Google..." : "Continuar com Google"}</span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/20 pt-4 text-[11px] font-semibold text-white/90 [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary-soft" />
            <span>Acesso exclusivo para colaboradores @konecta.com</span>
          </div>
        </div>
      </main>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}