import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  ChevronDown,
  FileSpreadsheet,
  GitCompareArrows,
  Gauge,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [indicadoresOpen, setIndicadoresOpen] = useState(true);
  const [analisesOpen, setAnalisesOpen] = useState(true);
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
  }, [onPainelRoute, onAnalisesRoute]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  }

  function handleAvatarClick() {
    setDrawerOpen(false);
    void navigate({ to: "/conta" });
  }

  function handleTabClick(tab: PainelTab) {
    setDrawerOpen(false);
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
    const targetView: AnalisesView = activeAnalisesView ?? "incluir";
    navigateToAnalisesView(targetView);
  }

  function handleAnalisesViewClick(view: AnalisesView) {
    navigateToAnalisesView(view);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
            Navegação
          </span>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            title={sidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border/80 bg-background/80 text-foreground hover:bg-surface-hover cursor-pointer transition-colors"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5 text-primary-soft" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5 text-primary-soft" />
            )}
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5 border-b border-border pb-4 text-center">
          <button
            type="button"
            onClick={handleAvatarClick}
            title="Ir para Minha conta"
            aria-label="Ir para Minha conta"
            className="group relative rounded-full focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-transform duration-200 hover:scale-105"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-14 w-14 rounded-full border border-border object-cover shadow-md group-hover:border-primary"
              />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-full border border-brand-indigo/40 bg-accent text-base font-extrabold text-primary-soft shadow-md group-hover:border-primary">
                {initials || "KL"}
              </div>
            )}
          </button>

          <div className="min-w-0 w-full">
            <button
              type="button"
              onClick={handleAvatarClick}
              className="truncate text-xs font-extrabold uppercase tracking-wide text-foreground hover:text-primary transition-colors cursor-pointer"
            >
              {fullName}
            </button>
            <div className="truncate text-[11px] text-muted-foreground">{email}</div>
          </div>

          <button
            type="button"
            onClick={() => void signOutEverywhere(queryClient)}
            className="btn-ghost-glass mt-1 px-3 py-1.5 text-[11px]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5 text-xs">
        <span className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
          Principal
        </span>

        {canViewPainel && (
          <div>
            <div className="flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 font-bold text-foreground hover:bg-secondary">
              <Link
                to="/painel"
                search={{}}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "flex flex-1 items-center gap-2.5 py-0.5 min-w-0",
                  onPainelRoute && "text-primary",
                )}
              >
                <BarChart3 className="h-4 w-4 shrink-0 text-primary-soft" />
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
                title={indicadoresOpen ? "Recolher" : "Expandir"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background/80 text-foreground hover:bg-surface-hover cursor-pointer transition-colors"
              >
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    indicadoresOpen && "rotate-180",
                  )}
                />
              </button>
            </div>

            {indicadoresOpen && (
              <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-border pl-2.5">
                {PAINEL_TABS.map((tab) => {
                  const Icon = TAB_ICONS[tab];
                  const isCurrent = onPainelRoute && (activeTab ?? "NPS") === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handleTabClick(tab)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors cursor-pointer",
                        isCurrent
                          ? "bg-primary/15 font-extrabold text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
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
          </div>
        )}

        {canViewAnalises && (
          <div className="mt-1">
            <div className="flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 font-bold text-foreground hover:bg-secondary">
              <a
                href="/analises?view=incluir"
                onClick={handleAnalisesRootClick}
                className={cn(
                  "flex flex-1 items-center gap-2.5 py-0.5 min-w-0 cursor-pointer",
                  onAnalisesRoute && "text-primary",
                )}
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary-soft" />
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
                title={analisesOpen ? "Recolher" : "Expandir"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background/80 text-foreground hover:bg-surface-hover cursor-pointer transition-colors"
              >
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    analisesOpen && "rotate-180",
                  )}
                />
              </button>
            </div>

            {analisesOpen && (
              <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-border pl-2.5">
                {ANALISES_VIEWS.map((item: AnalisesViewOption) => {
                  const isCurrent = onAnalisesRoute && activeAnalisesView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAnalisesViewClick(item.id)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors cursor-pointer",
                        isCurrent
                          ? "bg-primary/15 font-extrabold text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Percent className="h-3 w-3 shrink-0 opacity-75" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      <div className="flex flex-col gap-2.5 border-t border-border pt-3">
        <div className="px-1">
          <div className="text-xs font-extrabold tracking-tight text-foreground">konecta</div>
          <div className="text-[10px] text-muted-foreground">feel the pulse</div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="btn-ghost-glass flex w-full items-center justify-between px-3 py-2 text-xs"
        >
          <span className="flex items-center gap-2 font-semibold">
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-300" />
                <span>Modo Claro</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-primary-soft" />
                <span>Modo Escuro</span>
              </>
            )}
          </span>
          <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-black uppercase text-muted-foreground">
            {theme === "dark" ? "DARK" : "LIGHT"}
          </span>
        </button>

        {!allowed && (
          <div className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[10px] font-semibold text-primary-soft">
            Acesso restrito a @konecta.com
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen w-full">
      {!sidebarCollapsed && (
        <aside className="hidden w-[264px] shrink-0 border-r border-border bg-sidebar backdrop-blur-2xl lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>
      )}

      {sidebarCollapsed && (
        <div className="hidden lg:block fixed top-3 left-3 z-40">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expandir barra lateral"
            title="Expandir barra lateral"
            className="btn-ghost-glass p-2.5 shadow-lg"
          >
            <PanelLeftOpen className="h-4 w-4 text-primary-soft" />
          </button>
        </div>
      )}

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

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="h-full w-[272px] border-r border-border bg-popover shadow-2xl"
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
            <div className="h-[calc(100%-45px)]">{sidebarContent}</div>
          </aside>
        </div>
      )}

      <div className={cn("min-w-0 flex-1 p-3 md:p-5", sidebarCollapsed && "lg:pl-14")}>
        {children}
      </div>
    </div>
  );
}