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

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen p-4">
        <SidebarBody email={email} activeTab={activeTab} onSelectTab={onSelectTab} />
      </aside>

      <div className="lg:hidden sticky top-0 z-40 px-3 pt-3">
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

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="glass-strong w-80 border-r border-border p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SidebarBody
            email={email}
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex-1 min-w-0 p-3 md:p-5 lg:pl-1">{children}</div>
    </div>
  );
}

function SidebarBody({
  email,
  activeTab,
  onSelectTab,
  onNavigate,
}: {
  email: string;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  onNavigate?: () => void;
}) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPainel = pathname.startsWith("/painel");

  return (
    <div className="glass-panel flex h-full flex-col gap-6 p-4">
      <Link to="/" className="px-1 pt-1" onClick={onNavigate}>
        <BrandMark />
      </Link>

      <nav className="flex flex-col gap-1" aria-label="Indicadores">
        <span className="eyebrow px-2 pb-1">Indicadores</span>
        {PAINEL_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab];
          const isActive = onPainel && activeTab === tab;
          const content = (
            <>
              <span
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-lg border",
                  isActive
                    ? "border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                    : "border-border bg-secondary text-muted-foreground group-hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-[13px] font-bold">{PAINEL_TAB_LABELS[tab].label}</span>
                <span className="text-[10px] text-muted-foreground">{PAINEL_TAB_LABELS[tab].hint}</span>
              </span>
            </>
          );
          const cls = cn(
            "group flex items-center gap-3 rounded-xl px-2 py-1.5 text-left",
            isActive ? "bg-surface-hover text-foreground" : "text-foreground/85 hover:bg-secondary",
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

      <nav className="flex flex-col gap-1" aria-label="Conta">
        <span className="eyebrow px-2 pb-1">Conta</span>
        <Link
          to="/conta"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-2 py-2 text-[13px] font-bold text-foreground/85 hover:bg-secondary"
          activeProps={{ className: "bg-surface-hover text-foreground" }}
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-secondary text-muted-foreground">
            <UserRound className="h-4 w-4" />
          </span>
          Minha conta
        </Link>
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-xl border border-border bg-surface-deep p-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-indigo text-xs font-black uppercase text-foreground">
          {email.slice(0, 2)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold text-foreground">{email}</div>
          <div className="text-[10px] text-muted-foreground">Konecta · LATAM</div>
        </div>
        <button
          type="button"
          onClick={() => void signOutEverywhere(queryClient)}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-primary/20 hover:text-primary-soft"
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
