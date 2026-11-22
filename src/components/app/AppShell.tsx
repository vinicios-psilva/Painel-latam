import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  ClipboardCheck,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PhoneOff,
  RotateCcw,
  Search,
  Smile,
  Sun,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useTheme } from "@/hooks/use-theme";
import { PAINEL_TABS, PAINEL_TAB_LABELS, type PainelTab } from "@/lib/painel-tabs";
import { signOutEverywhere } from "@/lib/sign-out";
import { cn } from "@/lib/utils";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";

const TAB_ICONS: Record<PainelTab, LucideIcon> = {
  NPS: Smile,
  FCR: CircleCheckBig,
  Corte: PhoneOff,
  Rechamada: RotateCcw,
  Transferencia: ArrowLeftRight,
  Shortcall: Timer,
};

type AppShellProps = {
  email: string;
  activeTab?: PainelTab;
  onSelectTab?: (tab: PainelTab) => void;
  children: ReactNode;
};

export function AppShell({ email, activeTab, onSelectTab, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [morphDirection, setMorphDirection] = useState<"idle" | "expanding" | "collapsing">("idle");
  const [indicatorsOpen, setIndicatorsOpen] = useState(true);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [, startTransition] = useTransition();

  const { theme, toggleTheme } = useTheme();
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const meta = user?.user_metadata as Record<string, unknown> | undefined;

  const userFullName =
    (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
    (typeof meta?.["name"] === "string" && meta["name"]) ||
    profile?.full_name ||
    email.split("@")[0];

  const userAvatar =
    (typeof meta?.["avatar_url"] === "string" && meta["avatar_url"]) ||
    (typeof meta?.["picture"] === "string" && meta["picture"]) ||
    null;

  useEffect(() => {
    if (morphDirection === "idle") return;
    const timer = window.setTimeout(() => setMorphDirection("idle"), 460);
    return () => window.clearTimeout(timer);
  }, [morphDirection]);

  const toggleSidebar = (focusSearch = false) => {
    setIsExpanded((prev) => {
      const next = !prev;
      setMorphDirection(next ? "expanding" : "collapsing");
      setFlyoutOpen(false);
      if (!next) setNavSearch("");
      if (next && focusSearch) {
        window.setTimeout(() => searchInputRef.current?.focus(), 220);
      }
      return next;
    });
  };

  const handleTabSelect = (tab: PainelTab) => {
    if (!onSelectTab) return;
    startTransition(() => {
      requestAnimationFrame(() => {
        onSelectTab(tab);
      });
    });
  };

  return (
    <div className="flex min-h-screen">
      {/* Menu Lateral Flutuante (Desktop) */}
      <aside
        className={cn(
          "hidden lg:flex fixed left-4 top-4 bottom-4 z-50 transition-[width] duration-400 ease-[cubic-bezier(0.34,1.35,0.64,1)]",
          isExpanded ? "w-[260px]" : "w-[72px]",
        )}
      >
        {morphDirection !== "idle" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 28 200"
            preserveAspectRatio="none"
            className={cn(
              "pointer-events-none absolute -right-4 top-0 h-full w-5 text-[var(--popover)] opacity-90 transition-opacity duration-300",
              morphDirection === "expanding" ? "animate-wave-out" : "animate-wave-in",
            )}
          >
            <path
              fill="currentColor"
              d={
                morphDirection === "expanding"
                  ? "M0,0 C18,38 26,65 12,100 C-2,135 22,165 0,200 Z"
                  : "M0,0 C-10,40 22,72 16,105 C10,138 -8,168 0,200 Z"
              }
            />
          </svg>
        )}

        <button
          type="button"
          onClick={() => toggleSidebar(false)}
          className="glass-strong absolute -right-3 top-6 z-30 grid h-6 w-6 place-items-center rounded-full border border-border text-foreground shadow-md transition-transform duration-300 hover:scale-110 hover:border-primary hover:text-primary"
          aria-label={isExpanded ? "Recolher menu" : "Expandir menu"}
          title={isExpanded ? "Recolher menu" : "Expandir menu"}
        >
          {isExpanded ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <div className="glass-strong relative flex h-full w-full flex-col rounded-2xl border border-border px-3 py-4 shadow-[var(--shadow-glass)]">
          {/* Topo: Compacto quando recolhido -> Foto Google + Nome abaixo quando expandido */}
          <div className="mb-3 flex flex-col items-center">
            {!isExpanded ? (
              <Link
                to="/"
                className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--gradient-brand)] text-primary-foreground shadow-[var(--shadow-brand)] transition-transform hover:scale-105"
                title="Qualidade LATAM"
              >
                <span className="font-display text-sm font-extrabold tracking-tight">QL</span>
              </Link>
            ) : (
              <div className="sidebar-content-reveal flex w-full flex-col items-center rounded-xl border border-border bg-surface-deep/75 px-3 py-3.5 text-center">
                <div className="h-14 w-14 overflow-hidden rounded-xl border-2 border-primary/75 bg-brand-indigo shadow-[var(--shadow-brand)]">
                  {userAvatar ? (
                    <img
                      src={userAvatar}
                      alt={userFullName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-sm font-black uppercase text-primary-foreground">
                      {email.slice(0, 2)}
                    </div>
                  )}
                </div>
                <span className="mt-2.5 w-full truncate text-[13px] font-extrabold text-foreground">
                  {userFullName}
                </span>
                <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-soft">
                  {profile?.role ?? "Konecta · LATAM"}
                </span>
              </div>
            )}
          </div>

          {/* Busca Rápida */}
          <div className="mb-3">
            {!isExpanded ? (
              <button
                type="button"
                onClick={() => toggleSidebar(true)}
                className="mx-auto grid h-10 w-10 place-items-center rounded-xl border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary/45 hover:bg-surface-hover hover:text-foreground"
                title="Buscar no menu"
                aria-label="Buscar no menu"
              >
                <Search className="h-4 w-4" />
              </button>
            ) : (
              <div className="sidebar-content-reveal relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Buscar indicador..."
                  className="field-input !py-1.5 !pl-8 !pr-2 text-xs"
                />
              </div>
            )}
          </div>

          <SidebarNavigation
            email={email}
            userAvatar={userAvatar}
            activeTab={activeTab}
            onSelectTab={onSelectTab ? handleTabSelect : undefined}
            isExpanded={isExpanded}
            indicatorsOpen={indicatorsOpen}
            onToggleIndicators={() => setIndicatorsOpen((prev) => !prev)}
            flyoutOpen={flyoutOpen}
            setFlyoutOpen={setFlyoutOpen}
            navSearch={navSearch}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </div>
      </aside>

      {/* Barra Superior Mobile */}
      <div className="lg:hidden sticky top-0 z-40 w-full px-3 pt-3">
        <div className="glass-panel flex items-center justify-between rounded-2xl px-3 py-2.5">
          <BrandMark />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-ghost-glass h-9 w-9 rounded-xl"
              aria-label="Alternar tema"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-ghost-glass h-9 w-9 rounded-xl"
              aria-label="Abrir menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Menu Gaveta Mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="glass-strong w-80 border-r border-border p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mb-5 mt-2 flex flex-col items-center rounded-xl border border-border bg-surface-deep/75 p-4 text-center">
            <div className="h-14 w-14 overflow-hidden rounded-xl border-2 border-primary/75 bg-brand-indigo shadow-[var(--shadow-brand)]">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userFullName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-sm font-black uppercase text-primary-foreground">
                  {email.slice(0, 2)}
                </div>
              )}
            </div>
            <span className="mt-2.5 w-full truncate text-sm font-extrabold text-foreground">
              {userFullName}
            </span>
            <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-soft">
              {profile?.role ?? "Konecta · LATAM"}
            </span>
          </div>

          <SidebarNavigation
            email={email}
            userAvatar={userAvatar}
            activeTab={activeTab}
            onSelectTab={onSelectTab ? handleTabSelect : undefined}
            isExpanded={true}
            indicatorsOpen={indicatorsOpen}
            onToggleIndicators={() => setIndicatorsOpen((prev) => !prev)}
            flyoutOpen={false}
            setFlyoutOpen={() => {}}
            navSearch=""
            theme={theme}
            onToggleTheme={toggleTheme}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Conteúdo Principal */}
      <main
        className={cn(
          "flex min-w-0 flex-1 flex-col p-3 md:p-5 transition-[padding] duration-400 ease-[cubic-bezier(0.34,1.35,0.64,1)]",
          isExpanded ? "lg:pl-[288px]" : "lg:pl-[100px]",
        )}
      >
        {children}
      </main>
    </div>
  );
}

function SidebarNavigation({
  email,
  userAvatar,
  activeTab,
  onSelectTab,
  isExpanded,
  indicatorsOpen,
  onToggleIndicators,
  flyoutOpen,
  setFlyoutOpen,
  navSearch,
  theme,
  onToggleTheme,
  onNavigate,
}: {
  email: string;
  userAvatar: string | null;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  isExpanded: boolean;
  indicatorsOpen: boolean;
  onToggleIndicators: () => void;
  flyoutOpen: boolean;
  setFlyoutOpen: (open: boolean) => void;
  navSearch: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onNavigate?: () => void;
}) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPainel = pathname.startsWith("/painel");
  const onAnalises = pathname.startsWith("/analises");

  const filteredTabs = PAINEL_TABS.filter((tab) => {
    if (!navSearch.trim()) return true;
    const q = navSearch.toLowerCase();
    return (
      PAINEL_TAB_LABELS[tab].label.toLowerCase().includes(q) ||
      PAINEL_TAB_LABELS[tab].hint.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      {/* Seção Principal */}
      <div className="flex flex-col gap-2">
        <span
          className={cn(
            "eyebrow px-2",
            isExpanded ? "opacity-100" : "text-center text-[9px] tracking-wider opacity-80",
          )}
        >
          {isExpanded ? "Principal" : "Main"}
        </span>

        {/* 1. Grupo Indicadores (Com submenu em árvore) */}
        <div
          className="relative"
          onMouseEnter={() => {
            if (!isExpanded) setFlyoutOpen(true);
          }}
          onMouseLeave={() => {
            if (!isExpanded) setFlyoutOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => {
              if (isExpanded) {
                onToggleIndicators();
              } else {
                setFlyoutOpen(!flyoutOpen);
              }
            }}
            className={cn(
              "group flex w-full items-center rounded-xl border transition-all duration-200",
              onPainel
                ? "border-primary/35 bg-surface-hover/90 text-foreground"
                : "border-transparent text-foreground/85 hover:bg-secondary/70",
              isExpanded ? "justify-between px-2.5 py-2" : "justify-center p-1.5",
            )}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors",
                  onPainel
                    ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                    : "border-border bg-secondary text-muted-foreground group-hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </span>
              {isExpanded && (
                <span className="sidebar-content-reveal text-[13px] font-bold tracking-tight">
                  Indicadores
                </span>
              )}
            </div>

            {isExpanded && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform duration-200",
                  indicatorsOpen && "rotate-180",
                )}
              />
            )}
          </button>

          {/* Sub-itens em Árvore (Modo Expandido) */}
          {isExpanded && indicatorsOpen && (
            <div className="sidebar-content-reveal relative ml-5 mt-1.5 flex flex-col gap-1 border-l border-border/90 pl-3">
              {filteredTabs.map((tab) => {
                const Icon = TAB_ICONS[tab];
                const isActive = onPainel && activeTab === tab;
                const itemCls = cn(
                  "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-semibold transition-all duration-150",
                  isActive
                    ? "bg-primary/18 text-foreground font-bold ring-1 ring-primary/40"
                    : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
                );

                const inner = (
                  <>
                    <span className="absolute -left-3 top-1/2 h-px w-2.5 bg-border/90" />
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      )}
                    />
                    <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                  </>
                );

                return onSelectTab ? (
                  <button
                    key={tab}
                    type="button"
                    className={itemCls}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      onSelectTab(tab);
                      onNavigate?.();
                    }}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    key={tab}
                    to="/painel"
                    search={{ tab }}
                    className={itemCls}
                    onClick={onNavigate}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Flyout Flutuante Lateral (Modo Recolhido) */}
          {!isExpanded && flyoutOpen && (
            <div className="glass-strong sidebar-flyout-enter absolute left-[62px] top-0 z-50 w-52 rounded-xl border border-border p-2.5 shadow-[var(--shadow-glass)]">
              <div className="eyebrow px-2 pb-1.5">Indicadores</div>
              <div className="relative ml-2 flex flex-col gap-1 border-l border-border/90 pl-2.5">
                {PAINEL_TABS.map((tab) => {
                  const Icon = TAB_ICONS[tab];
                  const isActive = onPainel && activeTab === tab;
                  const flyCls = cn(
                    "relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground font-bold shadow-[var(--shadow-brand)]"
                      : "text-foreground/85 hover:bg-secondary",
                  );

                  const flyInner = (
                    <>
                      <span className="absolute -left-2.5 top-1/2 h-px w-2 bg-border/90" />
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                    </>
                  );

                  return onSelectTab ? (
                    <button
                      key={tab}
                      type="button"
                      className={flyCls}
                      onClick={() => {
                        onSelectTab(tab);
                        setFlyoutOpen(false);
                      }}
                    >
                      {flyInner}
                    </button>
                  ) : (
                    <Link
                      key={tab}
                      to="/painel"
                      search={{ tab }}
                      className={flyCls}
                      onClick={() => setFlyoutOpen(false)}
                    >
                      {flyInner}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2. Opção Principal Independente: Análises & Tratativas (FORA do submenu de Indicadores) */}
        <Link
          to="/analises"
          onClick={onNavigate}
          aria-current={onAnalises ? "page" : undefined}
          className={cn(
            "group relative flex items-center rounded-xl border transition-all duration-200",
            onAnalises
              ? "border-primary/35 bg-surface-hover/90 text-foreground"
              : "border-transparent text-foreground/85 hover:bg-secondary/70",
            isExpanded ? "gap-2.5 px-2.5 py-2" : "justify-center p-1.5",
          )}
        >
          <span
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors",
              onAnalises
                ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                : "border-border bg-secondary text-muted-foreground group-hover:text-foreground",
            )}
          >
            <ClipboardCheck className="h-4 w-4" />
          </span>

          {isExpanded ? (
            <span className="sidebar-content-reveal truncate text-[13px] font-bold tracking-tight">
              Análises & Tratativas
            </span>
          ) : (
            <span className="glass-strong pointer-events-none invisible absolute left-[62px] z-50 whitespace-nowrap rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-foreground opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
              Análises & Tratativas
            </span>
          )}
        </Link>
      </div>

      {/* Rodapé do Menu */}
      <div className="mt-auto flex flex-col gap-1.5 border-t border-border/80 pt-3">
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro"}
          className={cn(
            "group flex items-center rounded-xl border border-transparent text-foreground/85 transition-all hover:border-border hover:bg-secondary/70",
            isExpanded ? "justify-between px-2.5 py-2" : "justify-center p-1.5",
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-secondary text-primary-soft transition-colors group-hover:text-foreground">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </span>
            {isExpanded && (
              <span className="sidebar-content-reveal text-[12px] font-bold">
                {theme === "dark" ? "Modo Claro" : "Modo Escuro"}
              </span>
            )}
          </div>
          {isExpanded && (
            <span className="sidebar-content-reveal rounded-md border border-border bg-surface-deep px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-muted-foreground">
              {theme === "dark" ? "Dark" : "Light"}
            </span>
          )}
        </button>

        <Link
          to="/conta"
          onClick={onNavigate}
          title={!isExpanded ? "Minha conta" : undefined}
          className={cn(
            "group flex items-center rounded-xl text-foreground/85 transition-all hover:bg-secondary/70",
            isExpanded ? "gap-2.5 px-2.5 py-2" : "justify-center p-1.5",
          )}
          activeProps={{ className: "bg-surface-hover/90 ring-1 ring-primary/40 text-foreground" }}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-secondary text-muted-foreground group-hover:text-foreground">
            <UserRound className="h-4 w-4" />
          </span>
          {isExpanded && (
            <span className="sidebar-content-reveal truncate text-[12px] font-bold">
              Minha conta
            </span>
          )}
        </Link>

        {!isExpanded && (
          <div className="my-0.5 flex justify-center" title={email}>
            <div className="h-9 w-9 overflow-hidden rounded-lg border border-primary/60 bg-brand-indigo">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={email}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-[11px] font-black uppercase text-primary-foreground">
                  {email.slice(0, 2)}
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => void signOutEverywhere(queryClient)}
          title={!isExpanded ? "Encerrar sessão" : undefined}
          className={cn(
            "group flex items-center rounded-xl text-muted-foreground transition-all hover:bg-destructive/15 hover:text-destructive",
            isExpanded ? "gap-2.5 px-2.5 py-2" : "justify-center p-1.5",
          )}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-secondary group-hover:border-destructive/30 group-hover:bg-transparent">
            <LogOut className="h-4 w-4" />
          </span>
          {isExpanded && (
            <span className="sidebar-content-reveal truncate text-[12px] font-bold">
              Encerrar sessão
            </span>
          )}
        </button>
      </div>
    </div>
  );
}