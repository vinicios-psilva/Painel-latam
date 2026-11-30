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
  if (!raw || raw === "#" || raw === "/#") return "/painel";

  let candidate = raw.trim();
  if (!candidate) return "/painel";

  if (candidate.startsWith("http://") || candidate.startsWith("https://")) {
    try {
      const parsed = new URL(candidate);
      candidate = `${parsed.pathname}${parsed.search}`;
    } catch {
      return "/painel";
    }
  }

  // Remove eventual hash fragment (#access_token=... ou #)
  const hashIdx = candidate.indexOf("#");
  if (hashIdx !== -1) {
    candidate = candidate.slice(0, hashIdx);
  }

  if (!candidate || candidate === "/") return "/painel";
  if (!candidate.startsWith("/")) {
    candidate = `/${candidate}`;
  }

  if (candidate.startsWith("/auth")) {
    return "/painel";
  }

  return candidate;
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
      ? "Acesso restrito: utilize seu e-mail corporativo @konecta.com."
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
        setAuthError("Acesso restrito: utilize seu e-mail corporativo @konecta.com.");
        return;
      }
      setRedirectingAfterAuth(true);
      if (window.location.hash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      }
      void navigate({ to: targetPath, replace: true }).catch(() => {
        window.location.replace(targetPath);
      });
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
        className="glass-strong fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 animate-page-enter"
        role="status"
        aria-live="polite"
      >
        <BrandMark size="lg" />
        <div className="painel-spinner" />
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
          Login confirmado · Carregando painel…
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden px-4 py-6 sm:px-8">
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

        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(850px 520px at 85% 15%, oklch(0.606 0.235 15.8 / 0.14), transparent 60%), linear-gradient(180deg, rgba(10, 12, 34, 0.28) 0%, rgba(10, 12, 34, 0.20) 50%, rgba(10, 12, 34, 0.36) 100%)",
          }}
        />
      </div>

      <header className="animate-cascade-1 relative z-10 flex w-full items-center justify-between gap-4">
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

      <main className="relative z-10 my-auto flex w-full flex-1 items-center justify-center py-6">
        <div className="animate-cascade-2 w-full max-w-[430px] rounded-3xl bg-slate-950/32 p-8 text-center shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-10">
          <h1 className="animate-cascade-2 font-display text-3xl font-extrabold tracking-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.75)]">
            Login
          </h1>

          <p className="animate-cascade-3 mt-2.5 text-xs font-medium leading-relaxed text-white/95 sm:text-sm [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
            Entre com sua conta Google corporativa para acompanhar os indicadores de qualidade.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-destructive/35 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md [text-shadow:0_1px_4px_rgba(0,0,0,0.7)]"
            >
              {authError}
            </div>
          )}

          <div className="animate-cascade-4 mt-8">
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

          <div className="animate-cascade-5 mt-6 flex items-center justify-center gap-2 border-t border-white/15 pt-4 text-[11px] font-semibold text-white/90 [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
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