import { useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  ChevronDown,
  FileSpreadsheet,
  Gauge,
  GitCompareArrows,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  PhoneForwarded,
  PhoneMissed,
  Plane,
  UserCheck,
  X,
} from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { UserAvatar } from "@/components/app/UserAvatar";
import { ANALISES_VIEWS, type AnalisesView, type AnalisesViewOption } from "@/lib/analises-views";
import { PAINEL_TABS, PAINEL_TAB_LABELS, type PainelTab } from "@/lib/painel-tabs";
import type { AppRole } from "@/lib/access";
import { cn } from "@/lib/utils";

const TAB_ICONS: Record<PainelTab, typeof Gauge> = {
  NPS: Gauge,
  FCR: UserCheck,
  Corte: PhoneMissed,
  Rechamada: PhoneForwarded,
  Transferencia: GitCompareArrows,
  Shortcall: Activity,
};

const HOVER_ENTER_DELAY_MS = 70;
const HOVER_LEAVE_DELAY_MS = 120;

export type SideNavProps = {
  displayName: string;
  email: string;
  avatarUrl?: string | undefined;
  role: AppRole | null;
  allowed: boolean;
  canViewPainel: boolean;
  canViewAnalises: boolean;
  onPainelRoute: boolean;
  onAnalisesRoute: boolean;
  activeTab?: PainelTab | undefined;
  activeAnalisesView?: AnalisesView | undefined;
  onSelectTab: (tab: PainelTab) => void;
  onSelectAnalisesView: (view: AnalisesView) => void;
  onNavigateRootPainel: () => void;
  onAvatarClick: () => void;
  onSignOut: () => void;
  pinned: boolean;
  onPinnedChange: (next: boolean) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (next: boolean) => void;
};

export function SideNav({
  displayName,
  email,
  avatarUrl,
  role,
  allowed,
  canViewPainel,
  canViewAnalises,
  onPainelRoute,
  onAnalisesRoute,
  activeTab,
  activeAnalisesView,
  onSelectTab,
  onSelectAnalisesView,
  onNavigateRootPainel,
  onAvatarClick,
  onSignOut,
  pinned,
  onPinnedChange,
  mobileOpen,
  onMobileOpenChange,
}: SideNavProps) {
  const [hovered, setHovered] = useState(false);
  const [indicadoresOpen, setIndicadoresOpen] = useState(true);
  const [analisesOpen, setAnalisesOpen] = useState(true);
  const [flyoutGroup, setFlyoutGroup] = useState<"indicadores" | "analises" | null>(null);

  const hoverTimerRef = useRef<number | null>(null);
  const isExpanded = pinned || hovered;

  useEffect(() => {
    if (onPainelRoute) setIndicadoresOpen(true);
    if (onAnalisesRoute) setAnalisesOpen(true);
    setFlyoutGroup(null);
  }, [onPainelRoute, onAnalisesRoute]);

  useEffect(() => {
    if (isExpanded) {
      setFlyoutGroup(null);
    }
  }, [isExpanded]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen && !flyoutGroup) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onMobileOpenChange(false);
        setFlyoutGroup(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, flyoutGroup, onMobileOpenChange]);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setHovered(true);
    }, HOVER_ENTER_DELAY_MS);
  };

  const handleMouseLeave = () => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      if (!pinned) {
        setHovered(false);
      }
      setFlyoutGroup(null);
    }, HOVER_LEAVE_DELAY_MS);
  };

  const handleTogglePin = () => {
    const next = !pinned;
    onPinnedChange(next);
    if (!next) {
      setHovered(false);
    }
  };

  const handleTabAction = (tab: PainelTab) => {
    setFlyoutGroup(null);
    onMobileOpenChange(false);
    onSelectTab(tab);
  };

  const handleAnalisesAction = (view: AnalisesView) => {
    setFlyoutGroup(null);
    onMobileOpenChange(false);
    onSelectAnalisesView(view);
  };

  const toggleAriaLabel = pinned
    ? "Desafixar e recolher menu lateral"
    : "Fixar menu lateral expandido";

  const renderNavBody = (expanded: boolean, isMobileDrawer: boolean) => (
    <div className="flex flex-col gap-3 p-2.5">
      {/* Topo: Marca compacta + botão fixar/recolher no canto superior direito */}
      <div
        className={cn(
          "relative flex min-h-10 items-center border-b border-border/40 pb-2.5",
          expanded ? "justify-between gap-2" : "justify-center",
        )}
      >
        <button
          type="button"
          onClick={() => {
            onMobileOpenChange(false);
            setFlyoutGroup(null);
            onNavigateRootPainel();
          }}
          title="Qualidade LATAM — Ir para Indicadores"
          aria-label="Ir para o painel de Indicadores"
          className={cn(
            "flex min-h-10 items-center rounded-xl transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
            expanded ? "min-w-0 flex-1 gap-2.5 px-1" : "h-10 w-10 justify-center",
          )}
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--gradient-brand)] text-primary-foreground shadow-[var(--shadow-brand)]">
            <Plane className="h-4 w-4" aria-hidden="true" />
          </span>
          {expanded && (
            <div className="min-w-0 flex-1 truncate text-left leading-none">
              <span className="block truncate font-display text-sm font-extrabold tracking-tight text-foreground">
                Qualidade <span className="latam-brand-text">LATAM</span>
              </span>
              <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-primary-soft">
                by Konecta
              </span>
            </div>
          )}
        </button>

        {!isMobileDrawer && (
          <div className={cn("group/toggle relative shrink-0", !expanded && "absolute -right-2 -top-2")}>
            <button
              type="button"
              onClick={handleTogglePin}
              aria-expanded={expanded}
              aria-pressed={pinned}
              aria-label={toggleAriaLabel}
              title={toggleAriaLabel}
              className={cn(
                "flex items-center justify-center rounded-lg border border-border/50 bg-[var(--sidenav-bg-expanded)] text-muted-foreground shadow-sm transition-all duration-200 ease-out hover:border-primary-soft/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
                expanded ? "h-8 w-8" : "h-6 w-6 rounded-full",
                pinned && "border-primary-soft/60 bg-primary/20 text-primary-soft",
              )}
            >
              {pinned ? (
                <PanelLeftClose
                  className="h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              ) : (
                <PanelLeftOpen
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none",
                    expanded && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              )}
            </button>
            <span
              role="tooltip"
              className="pointer-events-none invisible absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-border/60 bg-popover/95 px-2.5 py-1 text-[11px] font-medium text-foreground opacity-0 shadow-lg transition-opacity duration-150 group-hover/toggle:visible group-hover/toggle:opacity-100 group-focus-within/toggle:visible group-focus-within/toggle:opacity-100 motion-reduce:transition-none"
            >
              {pinned ? "Desafixar menu" : "Fixar expandido"}
            </span>
          </div>
        )}
      </div>

      {/* Grupos e módulos */}
      <nav aria-label="Navegação principal" className="flex flex-col gap-1 text-xs">
        {canViewPainel && (
          <div
            className="relative"
            onMouseEnter={() => {
              if (!expanded && !isMobileDrawer) setFlyoutGroup("indicadores");
            }}
            onMouseLeave={() => {
              if (!expanded && !isMobileDrawer) setFlyoutGroup(null);
            }}
          >
            <div
              className={cn(
                "flex min-h-10 items-center rounded-xl transition-colors duration-150 motion-reduce:transition-none",
                onPainelRoute
                  ? "bg-white/10 font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-white/6 hover:text-foreground",
                expanded ? "justify-between px-2.5" : "justify-center px-0",
              )}
            >
              {expanded ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onMobileOpenChange(false);
                      onNavigateRootPainel();
                    }}
                    className="flex min-h-10 flex-1 items-center gap-2.5 min-w-0 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                  >
                    <BarChart3 className="h-4 w-4 shrink-0 text-primary-soft" aria-hidden="true" />
                    <span className="truncate">Indicadores</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndicadoresOpen((v) => !v)}
                    aria-expanded={indicadoresOpen}
                    aria-label={indicadoresOpen ? "Recolher indicadores" : "Expandir indicadores"}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none",
                        indicadoresOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setFlyoutGroup((prev) => (prev === "indicadores" ? null : "indicadores"))
                  }
                  onFocus={() => setFlyoutGroup("indicadores")}
                  aria-label="Indicadores"
                  aria-expanded={flyoutGroup === "indicadores"}
                  aria-haspopup="menu"
                  title="Indicadores"
                  className="flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                >
                  <BarChart3 className="h-4 w-4 text-primary-soft" aria-hidden="true" />
                </button>
              )}
            </div>

            {expanded && indicadoresOpen && (
              <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-border/50 pl-2.5">
                {PAINEL_TABS.map((tab) => {
                  const Icon = TAB_ICONS[tab];
                  const isCurrent = onPainelRoute && (activeTab ?? "NPS") === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handleTabAction(tab)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
                        isCurrent
                          ? "bg-primary/20 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-white/6 hover:text-foreground",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                      <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!expanded && !isMobileDrawer && flyoutGroup === "indicadores" && (
              <div
                role="menu"
                aria-label="Submódulos de Indicadores"
                className="ds-sidenav-flyout absolute left-full top-0 z-50 ml-3 w-48 rounded-2xl p-1.5"
              >
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-soft">
                  Indicadores
                </div>
                {PAINEL_TABS.map((tab) => {
                  const Icon = TAB_ICONS[tab];
                  const isCurrent = onPainelRoute && (activeTab ?? "NPS") === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="menuitem"
                      onClick={() => handleTabAction(tab)}
                      className={cn(
                        "flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
                        isCurrent
                          ? "bg-primary/20 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-white/10 hover:text-foreground",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                      <span>{PAINEL_TAB_LABELS[tab].label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {canViewAnalises && (
          <div
            className="relative mt-0.5"
            onMouseEnter={() => {
              if (!expanded && !isMobileDrawer) setFlyoutGroup("analises");
            }}
            onMouseLeave={() => {
              if (!expanded && !isMobileDrawer) setFlyoutGroup(null);
            }}
          >
            <div
              className={cn(
                "flex min-h-10 items-center rounded-xl transition-colors duration-150 motion-reduce:transition-none",
                onAnalisesRoute
                  ? "bg-white/10 font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-white/6 hover:text-foreground",
                expanded ? "justify-between px-2.5" : "justify-center px-0",
              )}
            >
              {expanded ? (
                <>
                  <a
                    href="/analises?view=incluir"
                    onClick={(e) => {
                      e.preventDefault();
                      handleAnalisesAction(activeAnalisesView ?? "incluir");
                    }}
                    className="flex min-h-10 flex-1 items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                  >
                    <FileSpreadsheet
                      className="h-4 w-4 shrink-0 text-primary-soft"
                      aria-hidden="true"
                    />
                    <span className="truncate">Análises</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setAnalisesOpen((v) => !v)}
                    aria-expanded={analisesOpen}
                    aria-label={analisesOpen ? "Recolher análises" : "Expandir análises"}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none",
                        analisesOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setFlyoutGroup((prev) => (prev === "analises" ? null : "analises"))
                  }
                  onFocus={() => setFlyoutGroup("analises")}
                  aria-label="Análises"
                  aria-expanded={flyoutGroup === "analises"}
                  aria-haspopup="menu"
                  title="Análises"
                  className="flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 text-primary-soft" aria-hidden="true" />
                </button>
              )}
            </div>

            {expanded && analisesOpen && (
              <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-border/50 pl-2.5">
                {ANALISES_VIEWS.map((item: AnalisesViewOption) => {
                  const isCurrent = onAnalisesRoute && activeAnalisesView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAnalisesAction(item.id)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
                        isCurrent
                          ? "bg-primary/20 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-white/6 hover:text-foreground",
                      )}
                    >
                      <Percent className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!expanded && !isMobileDrawer && flyoutGroup === "analises" && (
              <div
                role="menu"
                aria-label="Submódulos de Análises"
                className="ds-sidenav-flyout absolute left-full top-0 z-50 ml-3 w-48 rounded-2xl p-1.5"
              >
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-soft">
                  Análises
                </div>
                {ANALISES_VIEWS.map((item: AnalisesViewOption) => {
                  const isCurrent = onAnalisesRoute && activeAnalisesView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleAnalisesAction(item.id)}
                      className={cn(
                        "flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
                        isCurrent
                          ? "bg-primary/20 font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-white/10 hover:text-foreground",
                      )}
                    >
                      <Percent className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Rodapé (bottom): Perfil do usuário + role + Sair */}
      <footer
        data-testid="sidenav-user-footer"
        className="flex flex-col gap-2 border-t border-border/40 pt-2.5"
      >
        {!allowed && expanded && (
          <div className="rounded-lg border border-primary/35 bg-primary/15 px-2.5 py-1.5 text-[10px] font-semibold text-primary-soft">
            Acesso restrito a @konecta.com
          </div>
        )}

        <div
          className={cn(
            "flex items-center rounded-xl transition-colors",
            expanded ? "justify-between gap-1.5 bg-white/5 p-1.5" : "justify-center",
          )}
        >
          <button
            type="button"
            onClick={() => {
              onMobileOpenChange(false);
              setFlyoutGroup(null);
              onAvatarClick();
            }}
            title={`${displayName} · Abrir Minha conta`}
            aria-label={`Abrir perfil de ${displayName}`}
            className={cn(
              "group flex min-h-10 items-center rounded-lg text-left transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer",
              expanded ? "min-w-0 flex-1 gap-2.5 px-1 py-0.5" : "h-10 w-10 justify-center p-0",
            )}
          >
            <UserAvatar
              name={displayName}
              email={email}
              avatarUrl={avatarUrl}
              size="md"
              className="transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
            />
            {expanded && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-xs font-bold text-foreground">{displayName}</div>
                <div className="truncate text-[10px] text-muted-foreground">{email}</div>
                {role && (
                  <div className="mt-0.5 inline-flex items-center rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-soft">
                    {role}
                  </div>
                )}
              </div>
            )}
          </button>

          {expanded && (
            <button
              type="button"
              onClick={() => {
                onMobileOpenChange(false);
                onSignOut();
              }}
              aria-label="Sair"
              title="Sair"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {!expanded && (
          <button
            type="button"
            onClick={() => {
              onMobileOpenChange(false);
              onSignOut();
            }}
            aria-label="Sair"
            title="Sair"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors duration-150 hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </footer>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet: rail sticky no fluxo flex (zero sobreposição do <main>) */}
      <aside
        aria-label="Menu lateral"
        data-expanded={isExpanded ? "true" : "false"}
        data-pinned={pinned ? "true" : "false"}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={cn(
          "ds-sidenav sticky top-4 z-40 my-4 ml-4 hidden shrink-0 self-start max-h-[calc(100vh-2rem)] rounded-2xl md:block",
          isExpanded ? "w-[264px] overflow-y-auto" : "w-[72px] overflow-visible",
        )}
      >
        {renderNavBody(isExpanded, false)}
      </aside>

      {/* Mobile (< md): barra superior compacta */}
      <header className="ds-sidenav-topbar sticky top-0 z-40 flex h-14 w-full shrink-0 items-center justify-between px-3 md:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onMobileOpenChange(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/50 bg-white/5 text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <BrandMark className="origin-left scale-90" />
        </div>
        <button
          type="button"
          onClick={onAvatarClick}
          aria-label={`Abrir perfil de ${displayName}`}
          className="flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
        >
          <UserAvatar name={displayName} email={email} avatarUrl={avatarUrl} size="sm" />
        </button>
      </header>

      {/* Mobile Drawer Modal */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/65 backdrop-blur-xs md:hidden"
          onClick={() => onMobileOpenChange(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
        >
          <aside
            className="ds-sidenav m-3 h-fit max-h-[calc(100vh-1.5rem)] w-[272px] overflow-y-auto rounded-2xl"
            data-expanded="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/40 px-3 py-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary-soft">
                Menu
              </span>
              <button
                type="button"
                onClick={() => onMobileOpenChange(false)}
                aria-label="Fechar menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderNavBody(true, true)}
          </aside>
        </div>
      )}
    </>
  );
}
