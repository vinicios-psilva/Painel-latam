import { useEffect } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { AuthSessionState } from "@/lib/auth-session";
import appCss from "../styles.css?url";

export interface RouterAppContext {
  queryClient: QueryClient;
  auth: AuthSessionState;
}

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('latam_theme');var t=(s==='light'||s==='dark')?s:'dark';var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(t);}catch(e){document.documentElement.classList.add('dark');}})();`;

export const Route = createRootRouteWithContext<RouterAppContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Qualidade LATAM — Painel de Indicadores" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&family=Sora:wght@600;700;800&display=swap",
      },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const { queryClient, auth } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    let activeUserId = auth.user?.id ?? null;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUserId = session?.user?.id ?? null;

      if (event === "SIGNED_OUT") {
        activeUserId = null;
        queryClient.clear();
        void router.invalidate();
        return;
      }

      if (nextUserId !== activeUserId) {
        activeUserId = nextUserId;
        void queryClient.invalidateQueries({ queryKey: ["auth-session"] });
        void router.invalidate();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [auth.user?.id, queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <RootDocument>
        <Outlet />
      </RootDocument>
    </QueryClientProvider>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/25 selection:text-foreground">
        <div className="app-wallpaper" aria-hidden="true">
          <div className="app-wallpaper-tint" />
        </div>
        <div className="relative z-10 min-h-screen">{children}</div>
        <Toaster richColors position="top-right" />
        <Scripts />
      </body>
    </html>
  );
}