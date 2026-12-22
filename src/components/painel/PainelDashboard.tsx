import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Lock, ShieldAlert } from "lucide-react";

import shellHtml from "@/legacy/painel-shell.html?raw";
import engineCode from "@/legacy/painel-engine.js?raw";
import { PainelSkeletonScreen } from "@/components/ui/skeleton";
import { useUserPermissions } from "@/hooks/useUserPermissions";
import {
  loadPainelData,
  syncPainelDataIncremental,
  type PainelDataPayload,
} from "@/lib/painel-data";
import { isPainelTab, type PainelTab } from "@/lib/painel-tabs";
import { canUseFilters, type AppRole } from "@/lib/access";
import {
  applyUserPermissionsToPainelDom,
  isPageAllowed,
} from "@/lib/user-access";
import { supabase } from "@/integrations/supabase/client";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";

type LegacyWindow = Window & {
  __PAINEL_DATA__?: PainelDataPayload;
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

type SyncMetaPayloadRow = {
  dataset?: string;
  version?: number | string;
  row_count?: number;
};

const PAINEL_DATASETS_SET = new Set([
  "npsData",
  "fcrData",
  "quartisData",
  "filterOptions",
]);

let bootPromise: Promise<"fresh" | "reused"> | null = null;
let lastAppliedTab: PainelTab | null = null;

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
  if (w.__PAINEL_ENGINE_LOADED__ && w.__PAINEL_DATA__ && document.getElementById("painel-engine")) {
    return "reused";
  }

  const [data, chartMod, labelsMod] = await Promise.all([
    loadPainelData(),
    import("chart.js/auto"),
    import("chartjs-plugin-datalabels"),
  ]);

  w.__PAINEL_DATA__ = data;
  w.Chart = chartMod.default;
  w.ChartDataLabels = labelsMod.default;

  void import("xlsx").then((xlsxMod) => {
    w.XLSX = xlsxMod;
  });

  if (!document.getElementById("painel-engine")) {
    const script = document.createElement("script");
    script.id = "painel-engine";
    script.text = engineCode;
    document.body.appendChild(script);
  }
  w.__PAINEL_ENGINE_LOADED__ = true;
  return "fresh";
}

export function selectPainelTab(tab: PainelTab) {
  if (lastAppliedTab === tab) return;
  lastAppliedTab = tab;
  (window as LegacyWindow).changeTab?.(tab);
}

type Props = {
  initialTab?: PainelTab | undefined;
  onTabChange?: (tab: PainelTab) => void;
};

export function PainelDashboard({ initialTab, onTabChange }: Props) {
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const [userRole, setUserRole] = useState<AppRole | null>(profile?.role ?? null);
  const { permissions, invalidate: invalidatePermissions } = useUserPermissions(user?.id);

  const allowFilters = canUseFilters(userRole);
  const painelBlockedForUser =
    userRole !== "admin" && !isPageAllowed(permissions, "painel");

  const [status, setStatus] = useState<"loading" | "ready" | "error" | "forbidden">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const permissionsRef = useRef(permissions);
  permissionsRef.current = permissions;

  useEffect(() => {
    setUserRole(profile?.role ?? null);
  }, [profile?.role]);

  // Observador único com debounce para reaplicar acesso/permissões em mutações do DOM legado
  useEffect(() => {
    if (status !== "ready") return;

    const applyDomGuards = () => {
      const w = window as LegacyWindow;
      const roleForGuards = w.__USER_ROLE__ ?? userRole ?? null;
      applyAllFiltersAccess(canUseFilters(roleForGuards));
      applyUserPermissionsToPainelDom(permissionsRef.current, roleForGuards);
    };

    applyDomGuards();

    const targets = [
      document.getElementById("main-content-area"),
      document.getElementById("filters-container"),
      document.getElementById("filters-body"),
    ].filter((n): n is HTMLElement => Boolean(n));

    if (targets.length === 0) return;

    let debounceTimer: number | undefined;
    const observer = new MutationObserver(() => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(applyDomGuards, 150);
    });

    for (const target of targets) {
      observer.observe(target, { childList: true, subtree: true });
    }

    return () => {
      window.clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [permissions, userRole, status]);

  useEffect(() => {
    if (!user?.id) return;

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
          }
          void invalidatePermissions();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, invalidatePermissions]);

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
          const nextRow = (payload.new as SyncMetaPayloadRow | null) ?? null;
          const dataset = nextRow?.dataset;
          if (dataset && !PAINEL_DATASETS_SET.has(dataset)) {
            return;
          }

          const w = window as LegacyWindow;
          const prevTag = dataset ? w.__PAINEL_DATA__?.versions?.[dataset] : undefined;
          if (dataset && nextRow?.version !== undefined && prevTag) {
            const nextPrefix = `${String(nextRow.version)}:`;
            if (prevTag.startsWith(nextPrefix)) {
              return;
            }
          }

          syncQueueRef.current = syncQueueRef.current.then(async () => {
            try {
              const currentPayload = w.__PAINEL_DATA__ ?? (await loadPainelData());
              const updatedData = await syncPainelDataIncremental(currentPayload);
              if (updatedData === currentPayload) return;

              w.__PAINEL_DATA__ = updatedData;
              w.renderTable?.();
              attachDebouncedSearch();
              const roleNow = w.__USER_ROLE__ ?? null;
              applyAllFiltersAccess(canUseFilters(roleNow));
              applyUserPermissionsToPainelDom(permissionsRef.current, roleNow);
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
      if (isPainelTab(tab)) {
        lastAppliedTab = tab;
        onTabChange?.(tab);
      }
    };
    window.addEventListener("painel:tab", onTab);
    return () => window.removeEventListener("painel:tab", onTab);
  }, [onTabChange]);

  useEffect(() => {
    const w = window as LegacyWindow;
    w.__USER_ROLE__ = userRole;
    applyAllFiltersAccess(allowFilters);
    applyUserPermissionsToPainelDom(permissions, userRole);
  }, [userRole, allowFilters, status, permissions]);

  const runEngineInit = useCallback(
    (mode: "fresh" | "reused") => {
      const w = window as LegacyWindow;
      w.__USER_ROLE__ = userRole;
      w.__CAN_USE_FILTERS__ = allowFilters;

      if (mode === "reused" || !document.getElementById("enhanced-export-button")) {
        w.__enhancedInit?.();
      }
      w.init?.();
      attachDebouncedSearch();
      applyAllFiltersAccess(allowFilters);
      applyUserPermissionsToPainelDom(permissions, userRole);

      const targetTab: PainelTab = initialTab ?? "NPS";
      lastAppliedTab = targetTab;
      if (targetTab !== "NPS") {
        w.changeTab?.(targetTab);
        applyAllFiltersAccess(allowFilters);
        applyUserPermissionsToPainelDom(permissions, userRole);
      }
    },
    [allowFilters, initialTab, userRole, permissions],
  );

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setErrorMsg("");

    const currentBoot = bootPromise ?? bootEngine();
    bootPromise = currentBoot;

    currentBoot
      .then((mode) => {
        if (cancelled) return;
        runEngineInit(mode);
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
  }, [runEngineInit, user?.id]);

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

  if (status === "ready" && painelBlockedForUser) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="glass-panel max-w-md p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary-soft">
            <Lock className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-foreground">Acesso bloqueado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            O acesso a este módulo foi restringido pelo administrador do sistema.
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
      {status === "loading" && <PainelSkeletonScreen />}
      {status === "error" && (
        <div
          className="glass-strong fixed inset-0 z-70 flex flex-col items-center justify-center gap-4 text-xs font-bold uppercase tracking-widest text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <span className="text-destructive">Não foi possível carregar os dados.</span>
          <span className="normal-case font-normal tracking-normal">{errorMsg}</span>
          <button
            type="button"
            onClick={() => {
              bootPromise = null;
              window.location.reload();
            }}
            className="btn-brand px-4 py-2 text-xs normal-case tracking-normal"
          >
            Tentar novamente
          </button>
        </div>
      )}
    </div>
  );
}