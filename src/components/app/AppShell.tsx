import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  CircleCheckBig,
  LogOut,
  Menu,
  PhoneOff,
  RotateCcw,
  Smile,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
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

  return (
    <div className="flex min-h-screen">
      {/* Menu Lateral Retrátil em Estilo Pílula (Desktop) */}
      <aside
        className={cn(
          "hidden lg:flex fixed left-4 top-4 bottom-4 z-50 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isExpanded ? "w-64" : "w-[72px]",
        )}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        <div className="glass-strong flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-border/80 px-3 py-5 shadow-[var(--shadow-glass)]">
          {/* Topo do Menu: Logo compacta quando recolhido -> Foto Google + Nome abaixo quando expandido */}
          <div className="mb-4 flex flex-col items-center">
            {!isExpanded ? (
              <Link
                to="/"
                className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--gradient-brand)] text-primary-foreground shadow-[var(--shadow-brand)]"
                title="Qualidade LATAM"
              >
                <span className="font-display text-sm font-extrabold tracking-tight">QL</span>
              </Link>
            ) : (
              <div className="flex w-full flex-col items-center rounded-2xl border border-border/70 bg-surface-deep/80 px-3 py-4 text-center transition-all duration-300">
                <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-primary/70 bg-brand-indigo shadow-[var(--shadow-brand)]">
                  {userAvatar ? (
                    <img
                      src={userAvatar}
                      alt={userFullName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-sm font-black uppercase text-foreground">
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

          <SidebarNavItems
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            isExpanded={isExpanded}
          />
        </div>
      </aside>

      {/* Barra Superior Mobile */}
      <div className="lg:hidden sticky top-0 z-40 w-full px-3 pt-3">
        <div className="glass-panel flex items-center justify-between px-3 py-2.5">
          <BrandMark />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="btn-ghost-glass h-10 w-10"
            aria-label="Abrir menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Menu Gaveta Mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="glass-strong w-80 border-r border-border p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mb-6 mt-2 flex flex-col items-center rounded-2xl border border-border/70 bg-surface-deep/80 p-4 text-center">
            <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-primary/70 bg-brand-indigo shadow-[var(--shadow-brand)]">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userFullName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-sm font-black uppercase text-foreground">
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

          <SidebarNavItems
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            isExpanded={true}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Área Principal */}
      <main className="flex flex-1 min-w-0 flex-col p-3 md:p-5 lg:pl-[104px]">
        {children}
      </main>
    </div>
  );
}

function SidebarNavItems({
  activeTab,
  onSelectTab,
  onNavigate,
  isExpanded,
}: {
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  onNavigate?: () => void;
  isExpanded: boolean;
}) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPainel = pathname.startsWith("/painel");

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto overflow-x-hidden pr-0.5">
      <nav className="flex flex-col gap-1.5" aria-label="Indicadores">
        <span
          className={cn(
            "eyebrow px-2 transition-all duration-200",
            isExpanded ? "pb-1 opacity-100" : "h-0 overflow-hidden pb-0 opacity-0",
          )}
        >
          Indicadores
        </span>
        {PAINEL_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab];
          const isActive = onPainel && activeTab === tab;
          const content = (
            <>
              <span
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-all duration-200",
                  isActive
                    ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                    : "border-border/80 bg-secondary text-muted-foreground group-hover:bg-surface-hover group-hover:text-foreground",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {isExpanded && (
                <span className="ml-3 flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-[13px] font-bold text-foreground">
                    {PAINEL_TAB_LABELS[tab].label}
                  </span>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {PAINEL_TAB_LABELS[tab].hint}
                  </span>
                </span>
              )}
            </>
          );

          const cls = cn(
            "group flex items-center rounded-full text-left outline-none transition-all duration-200",
            isActive
              ? "bg-surface-hover/90 ring-1 ring-primary/40"
              : "hover:bg-secondary/60",
            isExpanded ? "px-2 py-1.5" : "justify-center p-1",
          );

          return onSelectTab ? (
            <button
              key={tab}
              type="button"
              className={cls}
              title={!isExpanded ? PAINEL_TAB_LABELS[tab].label : undefined}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                onSelectTab(tab);
                onNavigate?.();
              }}
            >
              {content}
            </button>
          ) : (
            <Link
              key={tab}
              to="/painel"
              search={{ tab }}
              className={cls}
              title={!isExpanded ? PAINEL_TAB_LABELS[tab].label : undefined}
              onClick={onNavigate}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      <div className="mx-auto h-px w-8 bg-border/80" />

      <nav className="mt-auto flex flex-col gap-1.5" aria-label="Conta">
        <span
          className={cn(
            "eyebrow px-2 transition-all duration-200",
            isExpanded ? "pb-1 opacity-100" : "h-0 overflow-hidden pb-0 opacity-0",
          )}
        >
          Conta
        </span>
        <Link
          to="/conta"
          onClick={onNavigate}
          title={!isExpanded ? "Minha conta" : undefined}
          className={cn(
            "group flex items-center rounded-full text-foreground/85 outline-none transition-all duration-200 hover:bg-secondary/60",
            isExpanded ? "px-2 py-1.5" : "justify-center p-1",
          )}
          activeProps={{ className: "bg-surface-hover/90 ring-1 ring-primary/40 text-foreground" }}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/80 bg-secondary text-muted-foreground transition-colors group-hover:bg-surface-hover group-hover:text-foreground">
            <UserRound className="h-[18px] w-[18px]" />
          </span>
          {isExpanded && (
            <span className="ml-3 truncate text-[13px] font-bold text-foreground">
              Minha conta
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => void signOutEverywhere(queryClient)}
          title={!isExpanded ? "Sair" : undefined}
          className={cn(
            "group flex items-center rounded-full text-muted-foreground outline-none transition-all duration-200 hover:bg-destructive/15 hover:text-destructive",
            isExpanded ? "px-2 py-1.5" : "justify-center p-1",
          )}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/80 bg-secondary transition-colors group-hover:border-destructive/30 group-hover:bg-transparent">
            <LogOut className="h-[18px] w-[18px]" />
          </span>
          {isExpanded && (
            <span className="ml-3 truncate text-[13px] font-bold">
              Sair
            </span>
          )}
        </button>
      </nav>
    </div>
  );
}