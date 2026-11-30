import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  FilePlus2,
  LogOut,
  Menu,
  Moon,
  PhoneOff,
  RotateCcw,
  ShieldAlert,
  Smile,
  Sun,
  Timer,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { useTheme } from "@/hooks/use-theme";
import { PAINEL_TABS, PAINEL_TAB_LABELS, type PainelTab } from "@/lib/painel-tabs";
import { signOutEverywhere } from "@/lib/sign-out";
import { cn } from "@/lib/utils";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";
import { hasMinRole, type AppRole } from "@/lib/access";
import { supabase } from "@/integrations/supabase/client";

export type AnalisesView = "incluir" | "detratores" | "analises" | "inadmissiveis";

type Props = {
  email: string;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  activeAnalisesView?: AnalisesView | undefined;
  children: ReactNode;
};

const TAB_ICONS: Record<PainelTab, typeof Smile> = {
  NPS: Smile,
  FCR: CheckCircle2,
  Corte: PhoneOff,
  Rechamada: RotateCcw,
  Transferencia: ArrowLeftRight,
  Shortcall: Timer,
};

const ANALISES_SUBITEMS: Array<{
  view: AnalisesView;
  label: string;
  icon: typeof FilePlus2;
  minRole: AppRole;
}> = [
  { view: "incluir", label: "Incluir análise", icon: FilePlus2, minRole: "analista" },
  { view: "detratores", label: "Base de Detratores", icon: UserCheck, minRole: "analista" },
  { view: "analises", label: "Base de Análises", icon: Database, minRole: "gestor" },
  { view: "inadmissiveis", label: "Inadmissíveis", icon: ShieldAlert, minRole: "gestor" },
];

export function AppShell({
  email,
  activeTab,
  onSelectTab,
  activeAnalisesView,
  children,
}: Props) {
  const queryClient = useQueryClient();
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const [userRole, setUserRole] = useState<AppRole | null>(profile?.role ?? null);
  const { theme, toggleTheme } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [indicatorsOpen, setIndicatorsOpen] = useState(pathname.startsWith("/painel"));
  const [analisesOpen, setAnalisesOpen] = useState(pathname.startsWith("/analises"));
  const [floatingMenu, setFloatingMenu] = useState<"indicadores" | "analises" | null>(null);

  const asideRef = useRef<HTMLElement | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setUserRole(profile?.role ?? null);
  }, [profile?.role]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`appshell-role-sync-${user.id}`)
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
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    if (pathname.startsWith("/painel")) setIndicatorsOpen(true);
    if (pathname.startsWith("/analises")) setAnalisesOpen(true);
    setFloatingMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!collapsed) setFloatingMenu(null);
  }, [collapsed]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (asideRef.current && !asideRef.current.contains(event.target as Node)) {
        setFloatingMenu(null);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
    };
  }, []);

  const clearHoverCloseTimer = () => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    clearHoverCloseTimer();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setFloatingMenu(null);
    }, 150);
  };

  const showAnalisesMenu = hasMinRole(userRole, "analista");
  const visibleAnalisesSubitems = ANALISES_SUBITEMS.filter((sub) =>
    hasMinRole(userRole, sub.minRole),
  );

  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
    (typeof meta?.["name"] === "string" && meta["name"]) ||
    profile?.full_name ||
    email.split("@")[0] ||
    "Colaborador";
  const avatarUrl =
    (typeof meta?.["avatar_url"] === "string" && meta["avatar_url"]) ||
    (typeof meta?.["picture"] === "string" && meta["picture"]) ||
    null;

  const isPainelRoute = pathname.startsWith("/painel");
  const isAnalisesRoute = pathname.startsWith("/analises");
  const isContaRoute = pathname.startsWith("/conta");

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div
        className={cn(
          "relative flex h-full w-full flex-col rounded-2xl border-2 border-border/90 bg-card/90 text-card-foreground shadow-[var(--shadow-glass)] backdrop-blur-2xl transition-colors",
          isCompact ? "items-center" : "",
        )}
      >
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="glass-strong absolute -right-3.5 top-7 z-30 grid h-7 w-7 place-items-center rounded-full border-2 border-border text-foreground shadow-md transition-transform duration-200 hover:scale-110 hover:border-primary hover:text-primary"
            aria-label={isCompact ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={isCompact ? "Expandir menu" : "Recolher menu"}
          >
            {isCompact ? (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}

        {/* Cabeçalho do perfil */}
        <div
          className={cn(
            "flex flex-col items-center rounded-t-2xl border-b border-border bg-surface-deep/60 text-center",
            isCompact ? "w-full px-2 py-4" : "px-4 py-5",
          )}
        >
          <div
            title={isCompact ? `${displayName} (${email})` : undefined}
            className={cn(
              "overflow-hidden rounded-full bg-brand-indigo ring-2 ring-primary/75 shadow-[var(--shadow-brand)]",
              isCompact ? "h-10 w-10" : "h-14 w-14",
            )}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-sm font-extrabold text-white">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          {!isCompact && (
            <>
              <span className="mt-2.5 w-full truncate text-[13.5px] font-bold tracking-tight text-foreground">
                {displayName}
              </span>
              <span className="mt-0.5 w-full truncate text-[11px] text-muted-foreground">
                {email}
              </span>
              <button
                type="button"
                onClick={() => void signOutEverywhere(queryClient)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground/90 transition-colors hover:border-destructive/50 hover:bg-destructive/15 hover:text-destructive"
              >
                <span>Sair</span>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Navegação */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto overflow-x-visible py-3">
          <nav className="flex flex-col gap-1.5 px-2" aria-label="Navegação Principal">
            {!isCompact && (
              <span className="px-3 pb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                Principal
              </span>
            )}

            {/* Grupo Indicadores */}
            <div
              className="relative"
              onMouseEnter={() => {
                if (isCompact) {
                  clearHoverCloseTimer();
                  setFloatingMenu("indicadores");
                }
              }}
              onMouseLeave={() => {
                if (isCompact) scheduleHoverClose();
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (isCompact) {
                    setFloatingMenu((prev) =>
                      prev === "indicadores" ? null : "indicadores",
                    );
                  } else {
                    setIndicatorsOpen((prev) => !prev);
                  }
                }}
                className={cn(
                  "group flex w-full items-center rounded-xl border transition-all duration-150",
                  isCompact ? "justify-center p-2.5" : "justify-between px-3 py-2.5",
                  isPainelRoute
                    ? "border-primary/45 bg-primary/15 font-bold text-foreground shadow-sm"
                    : "border-transparent font-medium text-foreground/85 hover:border-border hover:bg-surface-hover/60 hover:text-foreground",
                )}
              >
                <div className={cn("flex items-center", isCompact ? "justify-center" : "gap-3")}>
                  <BarChart3
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isPainelRoute
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground",
                    )}
                    aria-hidden="true"
                  />
                  {!isCompact && (
                    <span className="truncate text-[13px] tracking-tight">Indicadores</span>
                  )}
                </div>

                {!isCompact && (
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-200",
                      isPainelRoute ? "text-primary" : "text-muted-foreground",
                      indicatorsOpen && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                )}
              </button>

              {!isCompact && indicatorsOpen && (
                <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-border/90 pl-2.5">
                  {PAINEL_TABS.map((tab) => {
                    const Icon = TAB_ICONS[tab];
                    const current = isPainelRoute && (activeTab ?? "NPS") === tab;

                    return onSelectTab ? (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => {
                          onSelectTab(tab);
                          setMobileOpen(false);
                        }}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-all",
                          current
                            ? "border border-primary/35 bg-primary/15 font-bold text-foreground"
                            : "border border-transparent font-medium text-muted-foreground hover:bg-surface-hover/50 hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            current
                              ? "text-primary"
                              : "text-muted-foreground group-hover:text-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                      </button>
                    ) : (
                      <Link
                        key={tab}
                        to="/painel"
                        search={tab === "NPS" ? {} : { tab }}
                        onClick={() => setMobileOpen(false)}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-all",
                          current
                            ? "border border-primary/35 bg-primary/15 font-bold text-foreground"
                            : "border border-transparent font-medium text-muted-foreground hover:bg-surface-hover/50 hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            current
                              ? "text-primary"
                              : "text-muted-foreground group-hover:text-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Popover flutuante lateral de Indicadores quando recolhido */}
              {isCompact && floatingMenu === "indicadores" && (
                <div
                  onMouseEnter={clearHoverCloseTimer}
                  onMouseLeave={scheduleHoverClose}
                  className="glass-strong absolute left-[calc(100%+12px)] top-0 z-50 min-w-[190px] rounded-xl border-2 border-border/90 p-1.5 shadow-2xl"
                >
                  <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Indicadores
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {PAINEL_TABS.map((tab) => {
                      const Icon = TAB_ICONS[tab];
                      const current = isPainelRoute && (activeTab ?? "NPS") === tab;

                      return onSelectTab ? (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            onSelectTab(tab);
                            setFloatingMenu(null);
                          }}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                            current
                              ? "bg-primary/15 font-bold text-foreground"
                              : "font-medium text-foreground/85 hover:bg-surface-hover",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 text-primary-soft" />
                          <span>{PAINEL_TAB_LABELS[tab].label}</span>
                        </button>
                      ) : (
                        <Link
                          key={tab}
                          to="/painel"
                          search={tab === "NPS" ? {} : { tab }}
                          onClick={() => setFloatingMenu(null)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                            current
                              ? "bg-primary/15 font-bold text-foreground"
                              : "font-medium text-foreground/85 hover:bg-surface-hover",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 text-primary-soft" />
                          <span>{PAINEL_TAB_LABELS[tab].label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Grupo Análises */}
            {showAnalisesMenu && (
              <div
                className="relative"
                onMouseEnter={() => {
                  if (isCompact) {
                    clearHoverCloseTimer();
                    setFloatingMenu("analises");
                  }
                }}
                onMouseLeave={() => {
                  if (isCompact) scheduleHoverClose();
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCompact) {
                      setFloatingMenu((prev) => (prev === "analises" ? null : "analises"));
                    } else {
                      setAnalisesOpen((prev) => !prev);
                    }
                  }}
                  className={cn(
                    "group flex w-full items-center rounded-xl border transition-all duration-150",
                    isCompact ? "justify-center p-2.5" : "justify-between px-3 py-2.5",
                    isAnalisesRoute
                      ? "border-primary/45 bg-primary/15 font-bold text-foreground shadow-sm"
                      : "border-transparent font-medium text-foreground/85 hover:border-border hover:bg-surface-hover/60 hover:text-foreground",
                  )}
                >
                  <div className={cn("flex items-center", isCompact ? "justify-center" : "gap-3")}>
                    <ClipboardCheck
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isAnalisesRoute
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                      aria-hidden="true"
                    />
                    {!isCompact && (
                      <span className="truncate text-[13px] tracking-tight">Análises</span>
                    )}
                  </div>

                  {!isCompact && (
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform duration-200",
                        isAnalisesRoute ? "text-primary" : "text-muted-foreground",
                        analisesOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  )}
                </button>

                {!isCompact && analisesOpen && (
                  <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-border/90 pl-2.5">
                    {visibleAnalisesSubitems.map(({ view, label, icon: SubIcon }) => {
                      const current =
                        isAnalisesRoute && (activeAnalisesView ?? "incluir") === view;

                      return (
                        <Link
                          key={view}
                          to="/analises"
                          search={{ view }}
                          onClick={() => setMobileOpen(false)}
                          aria-current={current ? "page" : undefined}
                          className={cn(
                            "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-all",
                            current
                              ? "border border-primary/35 bg-primary/15 font-bold text-foreground"
                              : "border border-transparent font-medium text-muted-foreground hover:bg-surface-hover/50 hover:text-foreground",
                          )}
                        >
                          <SubIcon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              current
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                            aria-hidden="true"
                          />
                          <span className="truncate">{label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Popover flutuante lateral de Análises quando recolhido */}
                {isCompact && floatingMenu === "analises" && (
                  <div
                    onMouseEnter={clearHoverCloseTimer}
                    onMouseLeave={scheduleHoverClose}
                    className="glass-strong absolute left-[calc(100%+12px)] top-0 z-50 min-w-[200px] rounded-xl border-2 border-border/90 p-1.5 shadow-2xl"
                  >
                    <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Análises
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {visibleAnalisesSubitems.map(({ view, label, icon: SubIcon }) => {
                        const current =
                          isAnalisesRoute && (activeAnalisesView ?? "incluir") === view;

                        return (
                          <Link
                            key={view}
                            to="/analises"
                            search={{ view }}
                            onClick={() => setFloatingMenu(null)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                              current
                                ? "bg-primary/15 font-bold text-foreground"
                                : "font-medium text-foreground/85 hover:bg-surface-hover",
                            )}
                          >
                            <SubIcon className="h-3.5 w-3.5 shrink-0 text-primary-soft" />
                            <span>{label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Minha conta */}
            <Link
              to="/conta"
              onClick={() => setMobileOpen(false)}
              title={isCompact ? "Minha conta" : undefined}
              className={cn(
                "group flex w-full items-center rounded-xl border transition-all duration-150",
                isCompact ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
                isContaRoute
                  ? "border-primary/45 bg-primary/15 font-bold text-foreground shadow-sm"
                  : "border-transparent font-medium text-foreground/85 hover:border-border hover:bg-surface-hover/60 hover:text-foreground",
              )}
            >
              <UserRound
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isContaRoute
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground",
                )}
                aria-hidden="true"
              />
              {!isCompact && (
                <span className="truncate text-[13px] tracking-tight">Minha conta</span>
              )}
            </Link>
          </nav>

          {/* Rodapé: assinatura + alternância de tema */}
          <div className="mt-4 border-t border-border/90 px-2 pt-3">
            {!isCompact && (
              <div className="mb-2 px-2.5 text-[10px] text-muted-foreground">
                <span className="font-display font-bold text-foreground/90">konecta</span>{" "}
                <span>· feel the pulse</span>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              className={cn(
                "flex w-full items-center rounded-xl border border-border/80 bg-surface-deep/55 text-foreground/85 transition-colors hover:border-primary/40 hover:bg-surface-hover/60 hover:text-foreground",
                isCompact ? "justify-center p-2.5" : "justify-between px-3 py-2",
              )}
            >
              <div className={cn("flex items-center", isCompact ? "justify-center" : "gap-2.5")}>
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 shrink-0 text-primary-soft" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 shrink-0 text-primary-soft" aria-hidden="true" />
                )}
                {!isCompact && (
                  <span className="text-xs font-semibold">
                    {theme === "dark" ? "Modo Claro" : "Modo Escuro"}
                  </span>
                )}
              </div>

              {!isCompact && (
                <span className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-muted-foreground">
                  {theme === "dark" ? "Dark" : "Light"}
                </span>
              )}
            </button>

            {isCompact && (
              <button
                type="button"
                onClick={() => void signOutEverywhere(queryClient)}
                title="Sair"
                className="mt-2 flex w-full items-center justify-center rounded-xl border border-border/80 bg-surface-deep/55 p-2.5 text-foreground/80 transition-colors hover:border-destructive/50 hover:bg-destructive/15 hover:text-destructive"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Desktop Sidebar com borda em destaque */}
      <aside
        ref={asideRef}
        className={cn(
          "z-40 hidden shrink-0 p-3 pr-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-0 lg:block lg:h-screen",
          collapsed ? "w-[82px]" : "w-[264px]",
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Topbar com borda em destaque */}
      <div className="sticky top-0 z-40 w-full px-3 pt-3 lg:hidden">
        <div className="flex items-center justify-between rounded-2xl border-2 border-border/90 bg-card/90 px-3.5 py-2.5 shadow-[var(--shadow-glass)] backdrop-blur-2xl">
          <BrandMark size="default" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-ghost-glass h-9 w-9 rounded-xl border-2"
              aria-label="Alternar tema"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-primary-soft" />
              ) : (
                <Moon className="h-4 w-4 text-primary-soft" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-ghost-glass h-9 w-9 rounded-xl border-2"
              aria-label="Abrir menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Drawer Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <div className="relative z-10 h-full w-[276px] p-3">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
              className="btn-ghost-glass absolute right-5 top-5 z-20 h-8 w-8 rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Área principal */}
      <main className="flex min-w-0 flex-1 flex-col overflow-x-clip p-3 md:p-5">
        <div className="mx-auto flex w-full min-w-0 flex-1 flex-col">{children}</div>
      </main>
    </div>
  );
}