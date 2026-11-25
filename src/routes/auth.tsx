import { useEffect, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import heroWingTwilight from "@/assets/hero-wing-twilight.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { cn } from "@/lib/utils";

type AuthSearch = {
  redirect?: string;
  error?: string;
};

type BackgroundSlide = {
  id: string;
  src: string;
  caption: string;
};

const LATAM_CAROUSEL_SLIDES: BackgroundSlide[] = [
  {
    id: "wing-twilight",
    src: heroWingTwilight,
    caption: "Operação Aérea LATAM · Crepúsculo",
  },
  {
    id: "sunset-flight",
    src: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1920&q=85",
    caption: "Conexão Internacional · América do Sul",
  },
  {
    id: "cloud-wing",
    src: "https://images.unsplash.com/photo-1542296332-2e4473faf563?auto=format&fit=crop&w=1920&q=85",
    caption: "Excelência no Atendimento ao Passageiro",
  },
  {
    id: "night-runway",
    src: "https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1920&q=85",
    caption: "Monitoria & Qualidade Contínua",
  },
  {
    id: "sky-horizon",
    src: "https://images.unsplash.com/photo-1507812984078-917a274065be?auto=format&fit=crop&w=1920&q=85",
    caption: "Indicadores Estratégicos · Konecta LATAM",
  },
  {
    id: "aviation-fleet",
    src: "https://images.unsplash.com/photo-1529074963764-98f45c47344b?auto=format&fit=crop&w=1920&q=85",
    caption: "Performance Operacional em Tempo Real",
  },
];

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    error: typeof search["error"] === "string" ? search["error"] : undefined,
  }),
  beforeLoad: async ({ search }) => {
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
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(
    queryError === "domain"
      ? "Acesso restrito: utilize seu e-mail corporativo @konecta.com."
      : null,
  );

  // Avança automaticamente o carrossel de fundo a cada 6 segundos
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % LATAM_CAROUSEL_SLIDES.length);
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
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden px-4 py-6 sm:px-8">
      {/* Carrossel de Imagens de Fundo (Aviões / Atmosfera LATAM) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {LATAM_CAROUSEL_SLIDES.map((slide, index) => {
          const isCurrent = index === activeSlide;
          const imgSrc = failedSlides[slide.id] ? heroWingTwilight : slide.src;

          return (
            <div
              key={slide.id}
              className={cn(
                "absolute inset-0 transition-opacity duration-1000 ease-out",
                isCurrent ? "opacity-100" : "opacity-0",
              )}
            >
              <img
                src={imgSrc}
                alt=""
                onError={() =>
                  setFailedSlides((prev) => ({
                    ...prev,
                    [slide.id]: true,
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

        {/* Camada atmosférica com a paleta LATAM Night Indigo + Coral */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(900px 560px at 85% 15%, oklch(0.606 0.235 15.8 / 0.28), transparent 62%), radial-gradient(900px 620px at 15% 85%, oklch(0.295 0.189 272.7 / 0.55), transparent 65%), linear-gradient(180deg, oklch(0.12 0.07 278 / 0.52), oklch(0.10 0.06 280 / 0.68))",
          }}
        />
      </div>

      {/* Cabeçalho Superior: Marca Ampliada + Botão Início */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <Link to="/" className="transition-transform hover:scale-[1.02]">
          <BrandMark size="lg" />
        </Link>

        <Link
          to="/"
          className="btn-ghost-glass px-4 py-2 text-xs shadow-lg backdrop-blur-md"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Início</span>
        </Link>
      </header>

      {/* Cartão Centralizado em Glassmorfismo Translúcido (Inspirado na referência) */}
      <main className="relative z-10 my-auto flex w-full items-center justify-center py-8">
        <div className="w-full max-w-[430px] rounded-2xl border border-white/20 bg-[oklch(0.16_0.08_278/0.46)] p-8 text-center shadow-[0_28px_70px_-15px_rgba(4,6,28,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl sm:p-10">
          <span className="eyebrow inline-block">Acesso Corporativo</span>

          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
            Login
          </h1>

          <p className="mt-2.5 text-xs leading-relaxed text-white/80 sm:text-sm">
            Entre com sua conta Google corporativa para acompanhar os indicadores de qualidade.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-destructive/40 bg-destructive/20 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md"
            >
              {authError}
            </div>
          )}

          {/* Único método de autenticação: Google */}
          <div className="mt-8">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loadingGoogle}
              className="btn-google h-12 w-full rounded-xl text-sm font-semibold shadow-xl transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleGlyph />
              <span>{loadingGoogle ? "Conectando ao Google..." : "Continuar com Google"}</span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/15 pt-4 text-[11px] font-medium text-white/70">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary-soft" />
            <span>Acesso exclusivo para colaboradores @konecta.com</span>
          </div>
        </div>
      </main>

      {/* Rodapé com Indicadores Interativos do Carrossel */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-xs text-white/75 sm:flex-row">
        <span className="font-medium tracking-wide">
          {LATAM_CAROUSEL_SLIDES[activeSlide]?.caption}
        </span>

        <div className="flex items-center gap-2" role="tablist" aria-label="Imagens de fundo">
          {LATAM_CAROUSEL_SLIDES.map((slide, index) => {
            const isActive = index === activeSlide;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`Slide ${index + 1}: ${slide.caption}`}
                aria-selected={isActive}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  isActive
                    ? "w-8 bg-primary shadow-[var(--shadow-brand)]"
                    : "w-2 bg-white/35 hover:bg-white/65",
                )}
              />
            );
          })}
        </div>
      </footer>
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