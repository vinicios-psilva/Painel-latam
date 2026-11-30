import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import heroWingTwilight from "@/assets/hero-wing-twilight.jpg";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel max-w-md p-8 text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="btn-brand inline-flex items-center justify-center px-4 py-2 text-sm"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-panel max-w-md p-8 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente recarregar ou volte ao início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-brand inline-flex items-center justify-center px-4 py-2 text-sm"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="btn-ghost-glass inline-flex items-center justify-center px-4 py-2 text-sm"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('latam-painel-theme');
    var theme = (t === 'light') ? 'light' : 'dark';
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Qualidade LATAM" },
      { name: "description", content: "Painel de qualidade LATAM com KPIs de atendimento." },
      { name: "author", content: "Konecta" },
      { property: "og:title", content: "Painel Qualidade LATAM" },
      { property: "og:description", content: "Painel de qualidade LATAM com KPIs de atendimento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700;9..40,800&family=Sora:wght@600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        <div className="app-wallpaper" aria-hidden="true">
          <img
            src={heroWingTwilight}
            alt=""
            className="h-full w-full scale-[1.02] object-cover object-center blur-[2.5px]"
          />
          <div className="app-wallpaper-tint" />
        </div>

        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const routeContext = Route.useRouteContext();
  const fallbackClientRef = useRef<QueryClient | null>(null);
  if (!fallbackClientRef.current) {
    fallbackClientRef.current = new QueryClient();
  }
  const activeQueryClient = routeContext?.queryClient ?? fallbackClientRef.current;

  const router = useRouter();
  const lastAuthUserIdRef = useRef<string | null>(null);

  const { pathname, isLoading } = useRouterState({
    select: (s) => ({
      pathname: s.location.pathname,
      isLoading: s.isLoading || s.status === "pending",
    }),
  });

  const isEnteringApp =
    isLoading &&
    (pathname.startsWith("/painel") ||
      pathname.startsWith("/analises") ||
      pathname.startsWith("/conta") ||
      pathname === "/auth");

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      lastAuthUserIdRef.current = data.session?.user?.id ?? null;
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const nextUserId = session?.user?.id ?? null;

      if (event === "SIGNED_OUT") {
        lastAuthUserIdRef.current = null;
        activeQueryClient.clear();
        void router.invalidate();
        return;
      }

      if (event === "SIGNED_IN") {
        if (lastAuthUserIdRef.current !== nextUserId && nextUserId) {
          lastAuthUserIdRef.current = nextUserId;
          void activeQueryClient.invalidateQueries();
        } else {
          lastAuthUserIdRef.current = nextUserId;
        }
      }
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [router, activeQueryClient]);

  return (
    <QueryClientProvider client={activeQueryClient}>
      {isEnteringApp && (
        <div
          className="glass-strong fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5"
          role="status"
          aria-live="polite"
        >
          <BrandMark size="lg" />
          <div className="painel-spinner" />
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
            Preparando seu ambiente…
          </p>
        </div>
      )}

      <div key={pathname}>
        <Outlet />
      </div>

      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}