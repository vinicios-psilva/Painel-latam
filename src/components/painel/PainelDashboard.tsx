import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import shellHtml from "@/legacy/painel-shell.html?raw";
import engineCode from "@/legacy/painel-engine.js?raw";
import { loadPainelData, syncPainelDataIncremental } from "@/lib/painel-data";
import { isPainelTab, type PainelTab } from "@/lib/painel-tabs";
import { canUseFilters, type AppRole } from "@/lib/access";
import { supabase } from "@/integrations/supabase/client";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";

type LegacyWindow = Window & {
  __PAINEL_DATA__?: unknown;
  __PAINEL_ENGINE_LOADED__?: boolean;
  __USER_ROLE__?: AppRole | null;
  __CAN_USE_FILTERS__?: boolean;
  __ORIGINAL_ON_TIPO_PERIODO_CHANGE__?: (val: string) => void;
  __ORIGINAL_CLEAR_ALL_FILTERS__?: () => void;
  __enhancedInit?: () => void;
  init?: () => void;
  renderTable?: () => void;
  changeTab?: (tab: string) => void;
  onTipoPeriodoChange?: (val: string) => void;
  clearAllFilters?: () => void;
  closeAllDropdowns?: (e: MouseEvent) => void;
  Chart?: unknown;
  ChartDataLabels?: unknown;
  XLSX?: unknown;
};

let bootPromise: Promise<"fresh" | "reused"> | null = null;

const SHELL_MARKUP = { __html: shellHtml };

function applyAllFiltersAccess(allowFilters: boolean) {
  const w = window as LegacyWindow;
  w.__CAN_USE_FILTERS__ = allowFilters;

  const filtersPanel = document.getElementById("filters-panel");
  const filtersBody = document.getElementById("filters-body");
  const clearBtn = filtersPanel?.querySelector(
    'button[onclick="clearAllFilters()"]',
  ) as HTMLButtonElement | null;

  if (!allowFilters) {
    if (w.onTipoPeriodoChange && !w.__ORIGINAL_ON_TIPO_PERIODO_CHANGE__) {
      w.__ORIGINAL_ON_TIPO_PERIODO_CHANGE__ = w.onTipoPeriodoChange;
      w.onTipoPeriodoChange = () => {
        console.warn("Acesso negado: perfil Analista não pode utilizar os filtros.");
      };
    }

    if (w.clearAllFilters && !w.__ORIGINAL_CLEAR_ALL_FILTERS__) {
      w.__ORIGINAL_CLEAR_ALL_FILTERS__ = w.clearAllFilters;
      w.clearAllFilters = () => {
        console.warn("Acesso negado: perfil Analista não pode limpar filtros.");
      };
    }

    if (filtersBody) {
      filtersBody.style.opacity = "0.5";
      filtersBody.style.pointerEvents = "none";
      filtersBody.style.userSelect = "none";
      filtersBody.setAttribute("aria-disabled", "true");
      filtersBody.title = "Seu perfil (Analista) não possui permissão para utilizar os filtros.";

      filtersBody.querySelectorAll("input, select, button").forEach((el) => {
        (el as HTMLInputElement | HTMLSelectElement | HTMLButtonElement).disabled = true;
      });
    }

    if (clearBtn) {
      clearBtn.disabled = true;
      clearBtn.style.opacity = "0.5";
      clearBtn.style.pointerEvents = "none";
    }
  } else {
    if (w.__ORIGINAL_ON_TIPO_PERIODO_CHANGE__) {
      w.onTipoPeriodoChange = w.__ORIGINAL_ON_TIPO_PERIODO_CHANGE__;
    }
    if (w.__ORIGINAL_CLEAR_ALL_FILTERS__) {
      w.clearAllFilters = w.__ORIGINAL_CLEAR_ALL_FILTERS__;
    }

    if (filtersBody) {
      filtersBody.style.opacity = "";
      filtersBody.style.pointerEvents = "";
      filtersBody.style.userSelect = "";
      filtersBody.removeAttribute("aria-disabled");
      filtersBody.removeAttribute("title");

      filtersBody.querySelectorAll("input, select, button").forEach((el) => {
        (el as HTMLInputElement | HTMLSelectElement | HTMLButtonElement).disabled = false;
      });
    }

    if (clearBtn) {
      clearBtn.disabled = false;
      clearBtn.style.opacity = "";
      clearBtn.style.pointerEvents = "";
    }
  }
}

function attachDebouncedSearch() {
  const input = document.getElementById("agent-search-input") as HTMLInputElement | null;
  if (!input || input.dataset["debounced"] === "1") return;
  input.dataset["debounced"] = "1";
  input.removeAttribute("oninput");

  let timer: number | undefined;
  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      (window as LegacyWindow).renderTable?.();
    }, 200);
  });
}

async function bootEngine(): Promise<"fresh" | "reused"> {
  const w = window as LegacyWindow;
  if (w.__PAINEL_ENGINE_LOADED__) return "reused";

  // Carrega dados + Chart.js primeiro sem bloquear na biblioteca XLSX (~1MB)
  const [data, chartMod, labelsMod] = await Promise.all([
    loadPainelData(),
    import("chart.js/auto"),
    import("chartjs-plugin-datalabels"),
  ]);

  w.__PAINEL_DATA__ = data;
  w.Chart = chartMod.default;
  w.ChartDataLabels = labelsMod.default;

  // Pré-carrega XLSX silenciosamente em segundo plano para exportações
  void import("xlsx").then((xlsxMod) => {
    w.XLSX = xlsxMod;
  });

  const script = document.createElement("script");
  script.id = "painel-engine";
  script.text = engineCode;
  document.body.appendChild(script);
  w.__PAINEL_ENGINE_LOADED__ = true;
  return "fresh";
}

export function selectPainelTab(tab: PainelTab) {
  (window as LegacyWindow).changeTab?.(tab);
}

type Props = {
  initialTab?: PainelTab | undefined;
  onTabChange?: (tab: PainelTab) => void;
};

export function PainelDashboard({ initialTab, onTabChange }: Props) {
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const [userRole, setUserRole] = useState<AppRole | null>(profile?.role ?? null);
  const allowFilters = canUseFilters(userRole);

  const [status, setStatus] = useState<"loading" | "ready" | "error" | "forbidden">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    setUserRole(profile?.role ?? null);
  }, [profile?.role]);

  // 1. Sincronização em tempo real do cargo na tabela public.profiles
  useEffect(() => {
    if (!user?.id) return;

    const syncLatestRole = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (data?.role) {
        setUserRole(data.role);
      }
    };

    const channel = supabase
      .channel(`profile-role-sync-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const nextRole = (payload.new as { role?: AppRole } | null)?.role;
          if (nextRole) {
            setUserRole(nextRole);
          } else {
            void syncLatestRole();
          }
        },
      )
      .subscribe();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncLatestRole();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // 2. Sincronização incremental (Delta Fetch) apenas após a carga inicial estar pronta
  useEffect(() => {
    if (status !== "ready") return;

    const syncChannel = supabase
      .channel("painel-data-realtime-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "painel_sync_meta",
        },
        (payload) => {
          const meta = payload.new as { dataset?: string; deleted_count?: number } | undefined;
          syncQueueRef.current = syncQueueRef.current.then(async () => {
            try {
              const updatedData = await syncPainelDataIncremental(meta);
              const w = window as LegacyWindow;
              w.__PAINEL_DATA__ = updatedData;
              w.init?.();
              attachDebouncedSearch();
              applyAllFiltersAccess(canUseFilters(w.__USER_ROLE__));
            } catch (err) {
              console.error("[Painel Realtime] Falha ao sincronizar delta:", err);
            }
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(syncChannel);
    };
  }, [status]);

  useEffect(() => {
    const onTab = (e: Event) => {
      const tab = (e as CustomEvent<unknown>).detail;
      if (isPainelTab(tab)) onTabChange?.(tab);
    };
    window.addEventListener("painel:tab", onTab);
    return () => window.removeEventListener("painel:tab", onTab);
  }, [onTabChange]);

  useEffect(() => {
    const w = window as LegacyWindow;
    w.__USER_ROLE__ = userRole;
    applyAllFiltersAccess(allowFilters);

    const filtersBody = document.getElementById("filters-body");
    if (!filtersBody) return;

    const observer = new MutationObserver(() => {
      applyAllFiltersAccess(allowFilters);
    });
    observer.observe(filtersBody, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [userRole, allowFilters, status]);

  useEffect(() => {
    let cancelled = false;
    bootPromise ??= bootEngine();
    bootPromise
      .then((mode) => {
        if (cancelled) return;
        const w = window as LegacyWindow;
        w.__USER_ROLE__ = userRole;
        w.__CAN_USE_FILTERS__ = allowFilters;

        if (mode === "reused" || !document.getElementById("enhanced-export-button")) {
          w.__enhancedInit?.();
        }
        w.init?.();
        attachDebouncedSearch();
        applyAllFiltersAccess(allowFilters);

        if (initialTab && initialTab !== "NPS") {
          w.changeTab?.(initialTab);
          applyAllFiltersAccess(allowFilters);
        }
        setStatus("ready");
      })
      .catch((err: unknown) => {
        bootPromise = null;
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes("FORBIDDEN_EMAIL_DOMAIN")) {
          setStatus("forbidden");
          return;
        }
        console.error(err);
        setErrorMsg(message);
        setStatus("error");
      });

    const onDocClick = (e: MouseEvent) => (window as LegacyWindow).closeAllDropdowns?.(e);
    document.addEventListener("click", onDocClick);
    return () => {
      cancelled = true;
      document.removeEventListener("click", onDocClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === "forbidden") {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="glass-panel max-w-md p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary-soft">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-foreground">Acesso restrito</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Os dados do painel estão disponíveis apenas para e-mails corporativos @konecta.com. Entre com
            sua conta Konecta para continuar.
          </p>
          <Link to="/conta" className="btn-ghost-glass mt-6 px-4 py-2 text-xs">
            Ir para minha conta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div suppressHydrationWarning dangerouslySetInnerHTML={SHELL_MARKUP} />
      {status !== "ready" && (
        <div
          className="glass-strong fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          {status === "loading" ? (
            <>
              <div className="painel-spinner" />
              <span>Carregando indicadores…</span>
            </>
          ) : (
            <>
              <span className="text-destructive">Não foi possível carregar os dados.</span>
              <span className="normal-case tracking-normal font-normal">{errorMsg}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-brand px-4 py-2 text-xs normal-case tracking-normal"
              >
                Tentar novamente
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}