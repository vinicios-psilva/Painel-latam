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
  ChevronRight,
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
  const [isHovered, setIsHovered] = useState(false);
  const { user } = AuthenticatedRoute.useRouteContext();

  const userFullName = user?.user_metadata?.full_name ?? email.split("@")[0];
  const userAvatar = user?.user_metadata?.avatar_url;

  return (
    <div className="flex min-h-screen">
      {/* Desktop Pill Menu */}
      <aside
        className={cn(
          "hidden lg:flex fixed left-4 top-4 bottom-4 z-50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isHovered ? "w-64" : "w-[72px]"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="glass-strong h-full w-full flex flex-col gap-6 overflow-hidden py-5 px-3">
          {/* Header Profile / Logo */}
          <div className="flex items-center gap-3 px-1 mb-2">
            <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full border border-border bg-surface-deep shadow-sm overflow-hidden">
              {userAvatar ? (
                <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-black uppercase text-foreground">{email.slice(0, 2)}</span>
              )}
            </div>
            <div
              className={cn(
                "flex flex-col min-w-0 transition-all duration-300",
                isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4 absolute pointer-events-none"
              )}
            >
              <span className="text-sm font-bold text-foreground truncate block">{userFullName}</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Konecta Latam</span>
            </div>
          </div>

          <SidebarNavItems
            email={email}
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            isExpanded={isHovered}
          />
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 px-3 pt-3 w-full">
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

      {/* Mobile Sheet Menu */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="glass-strong w-80 border-r border-border p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex items-center gap-3 mb-8 mt-2 px-1">
            {userAvatar && (
              <img src={userAvatar} alt="Profile" className="w-10 h-10 rounded-full border border-border shadow-sm object-cover shrink-0" />
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-foreground truncate block">{userFullName}</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Konecta Latam</span>
            </div>
          </div>
          <SidebarNavItems
            email={email}
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            isExpanded={true}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <main 
        className={cn(
          "flex-1 min-w-0 flex flex-col p-3 md:p-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "lg:pl-[104px]" // Space for collapsed menu (72px) + gap
        )}
      >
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
  email: string;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  onNavigate?: () => void;
  isExpanded: boolean;
}) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPainel = pathname.startsWith("/painel");

  return (
    <div className="flex flex-col gap-6 flex-1">
      <nav className="flex flex-col gap-1.5" aria-label="Indicadores">
        <span 
          className={cn(
            "eyebrow px-2 pb-1 transition-all duration-300",
            isExpanded ? "opacity-100" : "opacity-0 h-0 pb-0 overflow-hidden"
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
                  "grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-all duration-300",
                  isActive
                    ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                    : "border-border bg-secondary text-muted-foreground group-hover:text-foreground group-hover:bg-surface-hover",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span 
                className={cn(
                  "flex flex-col leading-tight min-w-0 transition-all duration-300",
                  isExpanded ? "opacity-100 translate-x-0 w-auto ml-2" : "opacity-0 -translate-x-4 w-0 ml-0 absolute pointer-events-none"
                )}
              >
                <span className="text-[13px] font-bold text-foreground truncate">{PAINEL_TAB_LABELS[tab].label}</span>
                <span className="text-[10px] text-muted-foreground truncate">{PAINEL_TAB_LABELS[tab].hint}</span>
              </span>
            </>
          );
          const cls = cn(
            "group flex items-center rounded-xl text-left transition-all duration-300 outline-none",
            isActive ? "bg-surface-hover" : "hover:bg-secondary/50",
            isExpanded ? "p-1.5" : "p-0.5 justify-center"
          );
          return onSelectTab ? (
            <button
              key={tab}
              type="button"
              className={cls}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                onSelectTab(tab);
                onNavigate?.();
              }}
            >
              {content}
            </button>
          ) : (
            <Link key={tab} to="/painel" search={{ tab }} className={cls} onClick={onNavigate}>
              {content}
            </Link>
          );
        })}
      </nav>

      <nav className="flex flex-col gap-1.5 mt-auto" aria-label="Conta">
        <span 
          className={cn(
            "eyebrow px-2 pb-1 transition-all duration-300",
            isExpanded ? "opacity-100" : "opacity-0 h-0 pb-0 overflow-hidden"
          )}
        >
          Opções
        </span>
        <Link
          to="/conta"
          onClick={onNavigate}
          className={cn(
            "group flex items-center rounded-xl transition-all duration-300 outline-none hover:bg-secondary/50 text-foreground/85",
            isExpanded ? "p-1.5" : "p-0.5 justify-center"
          )}
          activeProps={{ className: "bg-surface-hover text-foreground" }}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary text-muted-foreground group-hover:text-foreground group-hover:bg-surface-hover transition-colors">
            <UserRound className="h-[18px] w-[18px]" />
          </span>
          <span 
            className={cn(
              "text-[13px] font-bold text-foreground truncate transition-all duration-300",
              isExpanded ? "opacity-100 translate-x-0 ml-3 w-auto" : "opacity-0 -translate-x-4 absolute w-0 pointer-events-none"
            )}
          >
            Minha conta
          </span>
        </Link>
        <button
          type="button"
          onClick={() => void signOutEverywhere(queryClient)}
          className={cn(
            "group flex items-center rounded-xl transition-all duration-300 outline-none hover:bg-destructive/10 text-muted-foreground hover:text-destructive",
            isExpanded ? "p-1.5" : "p-0.5 justify-center"
          )}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary group-hover:bg-transparent group-hover:border-destructive/20 transition-colors">
            <LogOut className="h-[18px] w-[18px]" />
          </span>
          <span 
            className={cn(
              "text-[13px] font-bold truncate transition-all duration-300",
              isExpanded ? "opacity-100 translate-x-0 ml-3 w-auto" : "opacity-0 -translate-x-4 absolute w-0 pointer-events-none"
            )}
          >
            Encerrar sessão
          </span>
        </button>
      </nav>
    </div>
  );
}