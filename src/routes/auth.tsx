import { useEffect, useState } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import heroWingTwilight from "@/assets/hero-wing-twilight.jpg";
import slide1SunsetBoeing from "@/assets/login-slides/photo-1775172935424-37dd3901e435.avif";
import slide2LatamAirbusBlue from "@/assets/login-slides/latam-capa-2025-2.jpg";
import slide3LatamPass from "@/assets/login-slides/latam-pass-capa-mc-2.jpeg";
import slide4LatamClouds from "@/assets/login-slides/images-4.jpg";
import slide5LatamA320Frontal from "@/assets/login-slides/M3-INT-LTM_A320_Op02_Frontal.jpg";
import slide6LatamE195Ground from "@/assets/login-slides/e195-e2_latam_ground_10.jpg";
import { BrandMark } from "@/components/brand/BrandMark";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail } from "@/lib/access";
import { cn } from "@/lib/utils";

type AuthSearch = {
  redirect?: string | undefined;
  error?: string | undefined;
};

const LATAM_FLEET_SLIDES: string[] = [
  slide1SunsetBoeing,
  slide2LatamAirbusBlue,
  slide3LatamPass,
  slide4LatamClouds,
  slide5LatamA320Frontal,
  slide6LatamE195Ground,
];

function getSafeRedirectTarget(raw?: string): string {
  if (!raw) return "/painel";
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const parsed = new URL(raw);
      return parsed.pathname + parsed.search || "/painel";
    } catch {
      return "/painel";
    }
  }
  return raw.startsWith("/") ? raw : "/painel";
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    error: typeof search["error"] === "string" ? search["error"] : undefined,
  }),
  beforeLoad: async ({ search }) => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (user && isAllowedEmail(user.email)) {
      throw redirect({ to: getSafeRedirectTarget(search.redirect) });
    }
  },
  component: AuthPage,
});

function AuthPage() {
  const { redirect: redirectTo, error: queryError } = Route.useSearch();
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [redirectingAfterAuth, setRedirectingAfterAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(
    queryError === "domain"
      ? "Acesso restrito: utilize o seu e-mail corporativo @konecta.com."
      : null,
  );

  const targetPath = getSafeRedirectTarget(redirectTo);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % LATAM_FLEET_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;

    const handleAuthenticatedUser = (email?: string | null) => {
      if (!active) return;
      if (!isAllowedEmail(email)) {
        setRedirectingAfterAuth(false);
        setLoadingGoogle(false);
        setAuthError("Acesso restrito: utilize o seu e-mail corporativo @konecta.com.");
        return;
      }
      setRedirectingAfterAuth(true);
      void navigate({ to: targetPath, replace: true });
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        handleAuthenticatedUser(data.session.user.email);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user) {
        handleAuthenticatedUser(session.user.email);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate, targetPath]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setLoadingGoogle(true);

    const callbackUrl = `${window.location.origin}/auth?redirect=${encodeURIComponent(targetPath)}`;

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

  if (redirectingAfterAuth) {
    return (
      <div
        className="glass-strong fixed inset-0 z-50 flex flex-col items-center justify-center gap-5"
        role="status"
        aria-live="polite"
      >
        <BrandMark size="lg" />
        <div className="painel-spinner" />
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
          Login confirmado · A carregar painel…
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden px-4 py-6 sm:px-8">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {LATAM_FLEET_SLIDES.map((src, index) => {
          const isCurrent = index === activeSlide;
          const resolvedSrc = failedSlides[index] ? heroWingTwilight : src;

          return (
            <div
              key={`${index}-${src}`}
              className={cn(
                "absolute inset-0 transition-opacity duration-700 ease-out",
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
                className="h-full w-full object-cover object-center"
              />
            </div>
          );
        })}

        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(850px 520px at 85% 15%, oklch(0.606 0.235 15.8 / 0.16), transparent 60%), linear-gradient(180deg, rgba(10, 12, 34, 0.34) 0%, rgba(10, 12, 34, 0.26) 50%, rgba(10, 12, 34, 0.42) 100%)",
          }}
        />
      </div>

      <header className="relative z-10 flex w-full items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center rounded-2xl border border-white/15 bg-slate-950/35 px-3.5 py-2 backdrop-blur-md transition-transform hover:scale-[1.02]"
        >
          <BrandMark size="lg" />
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-slate-950/45 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-950/65"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>Início</span>
        </Link>
      </header>

      <main className="relative z-10 flex w-full flex-1 items-center justify-center py-8">
        <div className="w-full max-w-[430px] rounded-3xl border border-white/15 bg-slate-950/45 p-8 text-center shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-10">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            Login
          </h1>

          <p className="mt-2.5 text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
            Entre com a sua conta Google corporativa para acompanhar os indicadores de qualidade.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-destructive/40 bg-destructive/30 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md"
            >
              {authError}
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loadingGoogle}
              className="btn-google flex min-h-12 w-full items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleGlyph />
              <span>{loadingGoogle ? "A ligar ao Google..." : "Continuar com Google"}</span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/15 pt-4 text-[11px] font-semibold text-white/90">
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