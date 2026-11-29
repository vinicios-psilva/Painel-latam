import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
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
  type LucideIcon,
} from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useTheme } from "@/hooks/use-theme";
import { hasMinRole, type AppRole } from "@/lib/access";
import { PAINEL_TABS, PAINEL_TAB_LABELS, type PainelTab } from "@/lib/painel-tabs";
import { signOutEverywhere } from "@/lib/sign-out";
import { cn } from "@/lib/utils";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";

export type AnalisesView = "incluir" | "detratores" | "analises" | "inadmissiveis";

export const ANALISES_SUB_ITEMS: Array<{
  id: AnalisesView;
  label: string;
  icon: LucideIcon;
  minRole: AppRole;
}> = [
  { id: "incluir", label: "Incluir análise", icon: FilePlus2, minRole: "analista" },
  { id: "detratores", label: "Base de Detratores", icon: UserCheck, minRole: "analista" },
  { id: "analises", label: "Base de Análises", icon: Database, minRole: "gestor" },
  { id: "inadmissiveis", label: "Inadmissíveis", icon: ShieldAlert, minRole: "gestor" },
];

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
  activeAnalisesView?: AnalisesView;
  children: ReactNode;
};

export function AppShell({
  email,
  activeTab,
  onSelectTab,
  activeAnalisesView,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [indicatorsOpen, setIndicatorsOpen] = useState(true);
  const [analisesOpen, setAnalisesOpen] = useState(true);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [analisesFlyoutOpen, setAnalisesFlyoutOpen] = useState(false);
  const [, startTransition] = useTransition();

  const { theme, toggleTheme } = useTheme();
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const userRole: AppRole = profile?.role ?? "analista";
  const meta = user?.user_metadata as Record<string, unknown> | undefined;

  const userFullName =
    (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
    (typeof meta?.["name"] === "string" && meta["name"]) ||
    profile?.full_name ||
    email.split("@")[0] ||
    email ||
    "Usuário";

  const userAvatar =
    (typeof meta?.["avatar_url"] === "string" && meta["avatar_url"]) ||
    (typeof meta?.["picture"] === "string" && meta["picture"]) ||
    null;

  useEffect(() => {
    const t1 = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 160);
    const t2 = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isExpanded]);

  const toggleSidebar = () => {
    setIsExpanded((prev) => !prev);
    setFlyoutOpen(false);
    setAnalisesFlyoutOpen(false);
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
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          "hidden lg:block lg:sticky lg:top-0 lg:h-screen shrink-0 p-3 pr-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-40",
          isExpanded ? "w-[264px]" : "w-[84px]",
        )}
      >
        <div className="glass-strong relative flex h-full w-full flex-col rounded-2xl border border-border shadow-[var(--shadow-glass)]">
          <button
            type="button"
            onClick={toggleSidebar}
            className="glass-strong absolute -right-3 top-7 z-30 grid h-6 w-6 place-items-center rounded-full border border-border text-foreground shadow-md transition-transform duration-200 hover:scale-110 hover:border-primary hover:text-primary"
            aria-label={isExpanded ? "Recolher menu" : "Expandir menu"}
            title={isExpanded ? "Recolher menu" : "Expandir menu"}
          >
            {isExpanded ? (
              <ChevronLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          <SidebarProfileHeader
            email={email}
            userFullName={userFullName}
            userAvatar={userAvatar}
            isExpanded={isExpanded}
          />

          <SidebarNavigation
            userRole={userRole}
            activeTab={activeTab}
            onSelectTab={onSelectTab ? handleTabSelect : undefined}
            activeAnalisesView={activeAnalisesView}
            isExpanded={isExpanded}
            indicatorsOpen={indicatorsOpen}
            onToggleIndicators={() => setIndicatorsOpen((prev) => !prev)}
            analisesOpen={analisesOpen}
            onToggleAnalises={() => setAnalisesOpen((prev) => !prev)}
            flyoutOpen={flyoutOpen}
            setFlyoutOpen={setFlyoutOpen}
            analisesFlyoutOpen={analisesFlyoutOpen}
            setAnalisesFlyoutOpen={setAnalisesFlyoutOpen}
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

      {/* Gaveta Mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="glass-strong w-72 border-r border-border p-0">
          <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
          <div className="flex h-full flex-col">
            <SidebarProfileHeader
              email={email}
              userFullName={userFullName}
              userAvatar={userAvatar}
              isExpanded={true}
            />
            <SidebarNavigation
              userRole={userRole}
              activeTab={activeTab}
              onSelectTab={onSelectTab ? handleTabSelect : undefined}
              activeAnalisesView={activeAnalisesView}
              isExpanded={true}
              indicatorsOpen={indicatorsOpen}
              onToggleIndicators={() => setIndicatorsOpen((prev) => !prev)}
              analisesOpen={analisesOpen}
              onToggleAnalises={() => setAnalisesOpen((prev) => !prev)}
              flyoutOpen={false}
              setFlyoutOpen={() => {}}
              analisesFlyoutOpen={false}
              setAnalisesFlyoutOpen={() => {}}
              theme={theme}
              onToggleTheme={toggleTheme}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Área Principal Responsiva */}
      <main className="flex min-w-0 flex-1 flex-col p-3 md:p-5 overflow-x-clip">
        <div className="mx-auto flex w-full min-w-0 flex-1 flex-col">{children}</div>
      </main>
    </div>
  );
}

function SidebarProfileHeader({
  email,
  userFullName,
  userAvatar,
  isExpanded,
}: {
  email: string;
  userFullName: string;
  userAvatar: string | null;
  isExpanded: boolean;
}) {
  const queryClient = useQueryClient();

  if (!isExpanded) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-t-2xl bg-surface-deep/45 px-2 py-5 border-b border-border">
        <div
          className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-primary/65 bg-brand-indigo shadow-[var(--shadow-brand)]"
          title={`${userFullName} (${email})`}
        >
          {userAvatar ? (
            <img
              src={userAvatar}
              alt={userFullName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-xs font-black uppercase text-primary-foreground">
              {email.slice(0, 2)}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void signOutEverywhere(queryClient)}
          title="Sair"
          aria-label="Sair"
          className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center rounded-t-2xl bg-surface-deep/45 px-4 py-6 text-center border-b border-border">
      <div className="h-16 w-16 overflow-hidden rounded-full ring-2 ring-primary/70 bg-brand-indigo shadow-[var(--shadow-brand)]">
        {userAvatar ? (
          <img
            src={userAvatar}
            alt={userFullName}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-base font-black uppercase text-primary-foreground">
            {email.slice(0, 2)}
          </div>
        )}
      </div>

      <span className="mt-3 w-full truncate text-[14px] font-bold tracking-tight text-foreground">
        {userFullName}
      </span>
      <span className="mt-0.5 w-full truncate text-[11px] text-muted-foreground">
        {email}
      </span>

      <button
        type="button"
        onClick={() => void signOutEverywhere(queryClient)}
        className="mt-3.5 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-foreground/85 transition-colors hover:bg-destructive/15 hover:text-destructive"
      >
        <span>Sair</span>
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function SidebarNavigation({
  userRole,
  activeTab,
  onSelectTab,
  activeAnalisesView,
  isExpanded,
  indicatorsOpen,
  onToggleIndicators,
  analisesOpen,
  onToggleAnalises,
  flyoutOpen,
  setFlyoutOpen,
  analisesFlyoutOpen,
  setAnalisesFlyoutOpen,
  theme,
  onToggleTheme,
  onNavigate,
}: {
  userRole: AppRole;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  activeAnalisesView?: AnalisesView | undefined;
  isExpanded: boolean;
  indicatorsOpen: boolean;
  onToggleIndicators: () => void;
  analisesOpen: boolean;
  onToggleAnalises: () => void;
  flyoutOpen: boolean;
  setFlyoutOpen: (open: boolean) => void;
  analisesFlyoutOpen: boolean;
  setAnalisesFlyoutOpen: (open: boolean) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPainel = pathname.startsWith("/painel");
  const onAnalises = pathname.startsWith("/analises");
  const onConta = pathname.startsWith("/conta");

  const allowedAnalisesItems = ANALISES_SUB_ITEMS.filter((item) =>
    hasMinRole(userRole, item.minRole),
  );

  return (
    <div className="flex flex-1 flex-col justify-between py-4 overflow-y-auto overflow-x-visible">
      <nav className="flex flex-col gap-1" aria-label="Navegação Principal">
        {/* 1. Indicadores */}
        <div
          className="relative"
          onMouseEnter={() => {
            if (!isExpanded) setFlyoutOpen(true);
          }}
          onMouseLeave={() => {
            if (!isExpanded) setFlyoutOpen(false);
          }}
        >
          {onPainel && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-[var(--shadow-brand)]"
            />
          )}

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
              "group flex w-full items-center transition-colors duration-150",
              isExpanded ? "justify-between px-5 py-2.5" : "justify-center py-3",
              onPainel
                ? "text-primary-soft font-bold"
                : "text-foreground/80 hover:bg-surface-hover/50 hover:text-foreground font-medium",
            )}
          >
            <div className="flex items-center gap-3.5">
              <BarChart3
                strokeWidth={1.75}
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  onPainel ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              {isExpanded && (
                <span className="truncate text-[13.5px] tracking-tight">Indicadores</span>
              )}
            </div>

            {isExpanded && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  onPainel ? "text-primary-soft" : "text-muted-foreground",
                  indicatorsOpen && "rotate-180",
                )}
              />
            )}
          </button>

          {isExpanded && indicatorsOpen && (
            <div className="mt-0.5 flex flex-col gap-0.5 pb-1 pl-7 pr-3">
              {PAINEL_TABS.map((tab) => {
                const Icon = TAB_ICONS[tab];
                const isActive = onPainel && activeTab === tab;

                const subCls = cn(
                  "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] transition-all duration-150",
                  isActive
                    ? "bg-primary/15 font-bold text-foreground"
                    : "font-medium text-muted-foreground hover:bg-surface-hover/50 hover:text-foreground",
                );

                const subInner = (
                  <>
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                        isActive ? "bg-primary" : "bg-muted-foreground/50 group-hover:bg-foreground",
                      )}
                    />
                    <Icon
                      strokeWidth={1.75}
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
                    className={subCls}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      onSelectTab(tab);
                      onNavigate?.();
                    }}
                  >
                    {subInner}
                  </button>
                ) : (
                  <Link
                    key={tab}
                    to="/painel"
                    search={{ tab }}
                    className={subCls}
                    onClick={onNavigate}
                  >
                    {subInner}
                  </Link>
                );
              })}
            </div>
          )}

          {!isExpanded && flyoutOpen && (
            <div className="absolute left-[64px] top-0 z-50 pl-3">
              <div className="glass-strong w-52 rounded-xl border border-border p-2 shadow-[var(--shadow-glass)]">
                <div className="eyebrow px-2.5 py-1.5">Indicadores</div>
                <div className="flex flex-col gap-0.5">
                  {PAINEL_TABS.map((tab) => {
                    const Icon = TAB_ICONS[tab];
                    const isActive = onPainel && activeTab === tab;
                    const flyCls = cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                      isActive
                        ? "bg-primary font-bold text-primary-foreground shadow-[var(--shadow-brand)]"
                        : "font-medium text-foreground/85 hover:bg-surface-hover",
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
                        <Icon strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                      </button>
                    ) : (
                      <Link
                        key={tab}
                        to="/painel"
                        search={{ tab }}
                        className={flyCls}
                        onClick={() => setFlyoutOpen(false)}
                      >
                        <Icon strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. Análises (Menu Suspenso com Controle de Visibilidade) */}
        <div
          className="relative"
          onMouseEnter={() => {
            if (!isExpanded) setAnalisesFlyoutOpen(true);
          }}
          onMouseLeave={() => {
            if (!isExpanded) setAnalisesFlyoutOpen(false);
          }}
        >
          {onAnalises && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-[var(--shadow-brand)]"
            />
          )}

          <button
            type="button"
            onClick={() => {
              if (isExpanded) {
                onToggleAnalises();
              } else {
                setAnalisesFlyoutOpen(!analisesFlyoutOpen);
              }
            }}
            className={cn(
              "group flex w-full items-center transition-colors duration-150",
              isExpanded ? "justify-between px-5 py-2.5" : "justify-center py-3",
              onAnalises
                ? "text-primary-soft font-bold"
                : "text-foreground/80 hover:bg-surface-hover/50 hover:text-foreground font-medium",
            )}
          >
            <div className="flex items-center gap-3.5">
              <ClipboardCheck
                strokeWidth={1.75}
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  onAnalises ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              {isExpanded && (
                <span className="truncate text-[13.5px] tracking-tight">Análises</span>
              )}
            </div>

            {isExpanded && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  onAnalises ? "text-primary-soft" : "text-muted-foreground",
                  analisesOpen && "rotate-180",
                )}
              />
            )}
          </button>

          {isExpanded && analisesOpen && (
            <div className="mt-0.5 flex flex-col gap-0.5 pb-1 pl-7 pr-3">
              {allowedAnalisesItems.map((item) => {
                const Icon = item.icon;
                const isActive = onAnalises && (activeAnalisesView ?? "incluir") === item.id;

                return (
                  <Link
                    key={item.id}
                    to="/analises"
                    search={{ view: item.id }}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] transition-all duration-150",
                      isActive
                        ? "bg-primary/15 font-bold text-foreground"
                        : "font-medium text-muted-foreground hover:bg-surface-hover/50 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                        isActive ? "bg-primary" : "bg-muted-foreground/50 group-hover:bg-foreground",
                      )}
                    />
                    <Icon
                      strokeWidth={1.75}
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {!isExpanded && analisesFlyoutOpen && (
            <div className="absolute left-[64px] top-0 z-50 pl-3">
              <div className="glass-strong w-56 rounded-xl border border-border p-2 shadow-[var(--shadow-glass)]">
                <div className="eyebrow px-2.5 py-1.5">Análises</div>
                <div className="flex flex-col gap-0.5">
                  {allowedAnalisesItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = onAnalises && (activeAnalisesView ?? "incluir") === item.id;

                    return (
                      <Link
                        key={item.id}
                        to="/analises"
                        search={{ view: item.id }}
                        onClick={() => setAnalisesFlyoutOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                          isActive
                            ? "bg-primary font-bold text-primary-foreground shadow-[var(--shadow-brand)]"
                            : "font-medium text-foreground/85 hover:bg-surface-hover",
                        )}
                      >
                        <Icon strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. Minha Conta */}
        <Link
          to="/conta"
          onClick={onNavigate}
          aria-current={onConta ? "page" : undefined}
          className={cn(
            "group relative flex items-center transition-colors duration-150",
            isExpanded ? "gap-3.5 px-5 py-2.5" : "justify-center py-3",
            onConta
              ? "text-primary-soft font-bold"
              : "text-foreground/80 hover:bg-surface-hover/50 hover:text-foreground font-medium",
          )}
        >
          {onConta && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-[var(--shadow-brand)]"
            />
          )}
          <UserRound
            strokeWidth={1.75}
            className={cn(
              "h-5 w-5 shrink-0 transition-colors",
              onConta ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
            )}
          />
          {isExpanded ? (
            <span className="truncate text-[13.5px] tracking-tight">Minha conta</span>
          ) : (
            <span className="glass-strong pointer-events-none invisible absolute left-[76px] z-50 whitespace-nowrap rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-foreground opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
              Minha conta
            </span>
          )}
        </Link>
      </nav>

      {/* Rodapé: Assinatura Konecta feel the pulse + Alternador de Tema */}
        {isExpanded && (
          <div className="mb-2 px-5 text-[10px] text-muted-foreground">
            <span className="font-display font-bold text-foreground/85">konecta</span>{" "}
            <span>· feel the pulse</span>
          </div>
        )}
      <div className="mt-4 border-t border-border/80 pt-3">
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
          className={cn(
            "group relative flex w-full items-center text-foreground/80 transition-colors hover:bg-surface-hover/50 hover:text-foreground",
            isExpanded ? "justify-between px-5 py-2.5" : "justify-center py-2.5",
          )}
        >
          <div className="flex items-center gap-3.5">
            {theme === "dark" ? (
              <Sun strokeWidth={1.75} className="h-5 w-5 shrink-0 text-primary-soft" />
            ) : (
              <Moon strokeWidth={1.75} className="h-5 w-5 shrink-0 text-primary-soft" />
            )}
            {isExpanded && (
              <span className="text-[13px] font-medium">
                {theme === "dark" ? "Modo Claro" : "Modo Escuro"}
              </span>
            )}
          </div>
          {isExpanded && (
            <span className="rounded-md border border-border bg-surface-deep px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-muted-foreground">
              {theme === "dark" ? "Dark" : "Light"}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}