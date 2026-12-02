import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GitCompareArrows,
  Gauge,
  LogOut,
  Menu,
  Moon,
  Percent,
  PhoneForwarded,
  PhoneMissed,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { selectPainelTab } from "@/components/painel/PainelDashboard";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";
import { signOutEverywhere } from "@/lib/sign-out";
import {
  ANALISES_VIEWS,
  type AnalisesView,
  type AnalisesViewOption,
} from "@/lib/analises-views";
import { PAINEL_TABS, type PainelTab } from "@/lib/painel-tabs";
import { isAllowedEmail, type AppRole } from "@/lib/access";
import {
  createDefaultPermissions,
  isPageAllowed,
  loadUserPermissions,
  type UserAccessPermissions,
} from "@/lib/user-access";
import { cn } from "@/lib/utils";

const TAB_ICONS: Record<PainelTab, typeof Gauge> = {
  NPS: Gauge,
  FCR: UserCheck,
  Corte: PhoneMissed,
  Rechamada: PhoneForwarded,
  Transferencia: GitCompareArrows,
  Shortcall: Activity,
};

function readInitialTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function applyTheme(next: "dark" | "light") {
  const root = document.documentElement;
  root.classList.toggle("light", next === "light");
  root.classList.toggle("dark", next === "dark");
  try {
    window.localStorage.setItem("latam_theme", next);
  } catch {
    // Ignora falha de armazenamento
  }
}

type Props = {
  email: string;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  activeAnalisesView?: AnalisesView | undefined;
  onSelectAnalisesView?: ((view: AnalisesView) => void) | undefined;
  children: ReactNode;
};

export function AppShell({
  email,
  activeTab,
  onSelectTab,
  activeAnalisesView,
  onSelectAnalisesView,
  children,
}: Props) {
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [theme, setTheme] = useState<"dark" | "light">(readInitialTheme);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [indicadoresOpen, setIndicadoresOpen] = useState(true);
  const [analisesOpen, setAnalisesOpen] = useState(true);
  const [flyoutGroup, setFlyoutGroup] = useState<"indicadores" | "analises" | null>(null);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [permissions, setPermissions] = useState<UserAccessPermissions>(() =>
    createDefaultPermissions(false),
  );

  const role: AppRole | null = profile?.role ?? null;
  const isAdmin = role === "admin";
  const canViewPainel = isAdmin || isPageAllowed(permissions, "painel");
  const canViewAnalises = isAdmin || isPageAllowed(permissions, "analises");

  const allowed = isAllowedEmail(email);
  const fullName: string = String(profile?.full_name?.trim() || email.split("@")[0] || "Usuário");
  const rawAvatar = user?.user_metadata?.["avatar_url"];
  const avatarUrl = typeof rawAvatar === "string" ? rawAvatar.trim() : "";
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() ?? "")
    .join("");

  useEffect(() => {
    if (!user?.id) {
      setPermissionsLoaded(true);
      return;
    }
    let active = true;
    void loadUserPermissions(user.id).then((loaded) => {
      if (!active) return;
      setPermissions(loaded);
      setPermissionsLoaded(true);
    });

    const onPermUpdate = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ userId?: string; permissions?: UserAccessPermissions }>
      ).detail;
      if (detail?.userId === user.id && detail.permissions) {
        setPermissions(detail.permissions);
        setPermissionsLoaded(true);
      }
    };
    window.addEventListener("latam:permissions-updated", onPermUpdate);
    return () => {
      active = false;
      window.removeEventListener("latam:permissions-updated", onPermUpdate);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!permissionsLoaded || isAdmin) return;
    const pathname = location.pathname;
    if (pathname.startsWith("/painel") && !canViewPainel) {
      void navigate({ to: "/conta" });
    } else if (pathname.startsWith("/analises") && !canViewAnalises) {
      void navigate({ to: "/conta" });
    }
  }, [permissionsLoaded, isAdmin, canViewPainel, canViewAnalises, location.pathname, navigate]);

  const onPainelRoute = location.pathname === "/painel";
  const onAnalisesRoute = location.pathname.startsWith("/analises");

  useEffect(() => {
    if (onPainelRoute) setIndicadoresOpen(true);
    if (onAnalisesRoute) setAnalisesOpen(true);
    setFlyoutGroup(null);
  }, [onPainelRoute, onAnalisesRoute, location.pathname]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  }

  function handleAvatarClick() {
    setDrawerOpen(false);
    setFlyoutGroup(null);
    void navigate({ to: "/conta" });
  }

  function handleTabClick(tab: PainelTab) {
    setDrawerOpen(false);
    setFlyoutGroup(null);
    if (onPainelRoute) {
      if (onSelectTab) {
        onSelectTab(tab);
      } else {
        selectPainelTab(tab);
      }
      return;
    }
    void navigate({
      to: "/painel",
      search: tab === "NPS" ? {} : { tab },
    });
  }

  function navigateToAnalisesView(view: AnalisesView) {
    setDrawerOpen(false);
    setFlyoutGroup(null);
    if (onAnalisesRoute && onSelectAnalisesView) {
      onSelectAnalisesView(view);
    }
    void navigate({
      to: "/analises",
      search: { view },
    });
  }

  function handleAnalisesRootClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (collapsed) {
      setFlyoutGroup((prev) => (prev === "analises" ? null : "analises"));
      return;
    }
    const targetView: AnalisesView = activeAnalisesView ?? "incluir";
    navigateToAnalisesView(targetView);
  }

  function handleAnalisesViewClick(view: AnalisesView) {
    navigateToAnalisesView(view);
  }

  const sidebarContent = (isCompact: boolean) => (
    <div
      className="relative flex h-full flex-col justify-between gap-4 px-3 py-4"
      onMouseLeave={() => {
        if (isCompact) setFlyoutGroup(null);
      }}
    >
      {/* Topo com marca/ícone */}
      <div className="flex flex-col gap-3">
        <div
          className={cn(
            "flex items-center px-1.5 pt-0.5",
            isCompact ? "justify-center" : "justify-between",
          )}
        >
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              void navigate({ to: "/painel", search: {} });
            }}
            className="flex items-center gap-2 text-left cursor-pointer"
            title="Painel Qualidade LATAM"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-foreground text-background shadow-sm">
              <Gauge className="h-4 w-4" />
            </span>
            {!isCompact && (
              <div className="leading-tight">
                <div className="text-xs font-extrabold tracking-tight text-foreground">
                  konecta
                </div>
                <div className="text-[10px] text-muted-foreground">feel the pulse</div>
              </div>
            )}
          </button>
        </div>

        {/* Seção MAIN */}
        <div className="mt-1 flex flex-col gap-1 text-xs">
          <div
            className={cn(
              "px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground",
              isCompact && "text-center px-0",
            )}
          >
            MAIN
          </div>

          {canViewPainel && (
            <div className="relative">
              <div
                className={cn(
                  "flex items-center rounded-xl transition-colors",
                  onPainelRoute
                    ? "bg-secondary/90 font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                  isCompact ? "justify-center p-2" : "justify-between px-2.5 py-2",
                )}
              >
                {isCompact ? (
                  <button
                    type="button"
                    onClick={() =>
                      setFlyoutGroup((prev) => (prev === "indicadores" ? null : "indicadores"))
                    }
                    title="Indicadores"
                    className="flex items-center justify-center cursor-pointer"
                  >
                    <BarChart3 className="h-4 w-4 text-foreground" />
                  </button>
                ) : (
                  <>
                    <Link
                      to="/painel"
                      search={{}}
                      onClick={() => setDrawerOpen(false)}
                      className="flex flex-1 items-center gap-2.5 min-w-0"
                    >
                      <BarChart3 className="h-4 w-4 shrink-0 text-foreground/80" />
                      <span className="truncate">Indicadores</span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIndicadoresOpen((v) => !v);
                      }}
                      aria-expanded={indicadoresOpen}
                      aria-label={indicadoresOpen ? "Recolher indicadores" : "Expandir indicadores"}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground cursor-pointer"
                    >
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          indicadoresOpen && "rotate-180",
                        )}
                      />
                    </button>
                  </>
                )}
              </div>

              {!isCompact && indicadoresOpen && (
                <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-border pl-3">
                  {PAINEL_TABS.map((tab) => {
                    const Icon = TAB_ICONS[tab];
                    const isCurrent = onPainelRoute && (activeTab ?? "NPS") === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => handleTabClick(tab)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer",
                          isCurrent
                            ? "bg-secondary font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        <span>
                          {tab === "Transferencia"
                            ? "Transferência"
                            : tab === "Corte"
                              ? "% Corte"
                              : tab}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {isCompact && flyoutGroup === "indicadores" && (
                <div className="absolute left-full top-0 z-50 ml-2.5 w-44 rounded-xl border border-border bg-popover p-1.5 shadow-xl">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Indicadores
                  </div>
                  {PAINEL_TABS.map((tab) => {
                    const isCurrent = onPainelRoute && (activeTab ?? "NPS") === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => handleTabClick(tab)}
                        className={cn(
                          "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                          isCurrent
                            ? "bg-secondary font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        {tab === "Transferencia"
                          ? "Transferência"
                          : tab === "Corte"
                            ? "% Corte"
                            : tab}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {canViewAnalises && (
            <div className="relative mt-0.5">
              <div
                className={cn(
                  "flex items-center rounded-xl transition-colors",
                  onAnalisesRoute
                    ? "bg-secondary/90 font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                  isCompact ? "justify-center p-2" : "justify-between px-2.5 py-2",
                )}
              >
                {isCompact ? (
                  <button
                    type="button"
                    onClick={() =>
                      setFlyoutGroup((prev) => (prev === "analises" ? null : "analises"))
                    }
                    title="Análises"
                    className="flex items-center justify-center cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-foreground" />
                  </button>
                ) : (
                  <>
                    <a
                      href="/analises?view=incluir"
                      onClick={handleAnalisesRootClick}
                      className="flex flex-1 items-center gap-2.5 min-w-0 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4 shrink-0 text-foreground/80" />
                      <span className="truncate">Análises</span>
                    </a>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAnalisesOpen((v) => !v);
                      }}
                      aria-expanded={analisesOpen}
                      aria-label={analisesOpen ? "Recolher análises" : "Expandir análises"}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground cursor-pointer"
                    >
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          analisesOpen && "rotate-180",
                        )}
                      />
                    </button>
                  </>
                )}
              </div>

              {!isCompact && analisesOpen && (
                <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-border pl-3">
                  {ANALISES_VIEWS.map((item: AnalisesViewOption) => {
                    const isCurrent = onAnalisesRoute && activeAnalisesView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAnalisesViewClick(item.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer",
                          isCurrent
                            ? "bg-secondary font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                        )}
                      >
                        <Percent className="h-3 w-3 shrink-0 opacity-75" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {isCompact && flyoutGroup === "analises" && (
                <div className="absolute left-full top-0 z-50 ml-2.5 w-44 rounded-xl border border-border bg-popover p-1.5 shadow-xl">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Análises
                  </div>
                  {ANALISES_VIEWS.map((item: AnalisesViewOption) => {
                    const isCurrent = onAnalisesRoute && activeAnalisesView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAnalisesViewClick(item.id)}
                        className={cn(
                          "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                          isCurrent
                            ? "bg-secondary font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rodapé: tema + card do usuário (abre Minha conta) */}
      <div className="flex flex-col gap-2.5 border-t border-border/70 pt-3">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Modo Claro" : "Modo Escuro"}
          className={cn(
            "flex items-center rounded-xl border border-border/70 bg-secondary/40 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer",
            isCompact ? "justify-center p-2" : "w-full justify-between px-3 py-2",
          )}
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-foreground/80" />
            )}
            {!isCompact && <span>{theme === "dark" ? "Modo Claro" : "Modo Escuro"}</span>}
          </span>
          {!isCompact && (
            <span className="rounded bg-background/80 px-1.5 py-0.5 text-[9px] font-bold uppercase">
              {theme === "dark" ? "DARK" : "LIGHT"}
            </span>
          )}
        </button>

        {!allowed && !isCompact && (
          <div className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[10px] font-semibold text-primary-soft">
            Acesso restrito a @konecta.com
          </div>
        )}

        <div
          className={cn(
            "flex items-center rounded-2xl border border-border/80 bg-secondary/45 transition-colors hover:bg-secondary/80",
            isCompact ? "justify-center p-1.5" : "justify-between gap-2 p-2",
          )}
        >
          <button
            type="button"
            onClick={handleAvatarClick}
            title={`${fullName} · Abrir Minha conta`}
            className={cn(
              "flex items-center text-left min-w-0 cursor-pointer",
              isCompact ? "justify-center" : "flex-1 gap-2.5",
            )}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-xs font-extrabold text-foreground">
                {initials || "KL"}
              </div>
            )}

            {!isCompact && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-xs font-bold text-foreground">{fullName}</div>
                <div className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                  {role ?? "usuário"}
                </div>
              </div>
            )}
          </button>

          {!isCompact && (
            <button
              type="button"
              onClick={() => void signOutEverywhere(queryClient)}
              title="Sair"
              aria-label="Sair"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-background/80 hover:text-foreground cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen w-full">
      {/* Sidebar Desktop com botão flutuante de recolher/expandir na borda */}
      <aside
        className={cn(
          "relative hidden shrink-0 border-r border-border bg-sidebar/95 backdrop-blur-2xl transition-all duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-[252px]",
        )}
      >
        <button
          type="button"
          onClick={() => {
            setFlyoutGroup(null);
            setCollapsed((v) => !v);
          }}
          aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
          title={collapsed ? "Expandir" : "Recolher"}
          className="absolute -right-3 top-6 z-30 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground shadow-md hover:text-foreground cursor-pointer transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="sticky top-0 h-screen">{sidebarContent(collapsed)}</div>
      </aside>

      {/* Botão Mobile */}
      <div className="lg:hidden fixed top-3 left-3 z-50">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu de navegação"
          className="btn-ghost-glass p-2.5"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Drawer Mobile */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="h-full w-[264px] border-r border-border bg-popover shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end border-b border-border px-3 py-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-45px)]">{sidebarContent(false)}</div>
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 p-3 md:p-5">{children}</div>
    </div>
  );
}