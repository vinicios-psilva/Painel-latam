import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

import { SideNav } from "@/components/app/SideNav";
import { getUserIdentity } from "@/components/app/UserAvatar";
import { useUserPermissions } from "@/hooks/useUserPermissions";
import { selectPainelTab } from "@/lib/painel-bridge";
import { Route as AuthenticatedRoute } from "@/routes/_authenticated/route";
import { signOutEverywhere } from "@/lib/sign-out";
import type { AnalisesView } from "@/lib/analises-views";
import type { PainelTab } from "@/lib/painel-tabs";
import { isAllowedEmail, type AppRole } from "@/lib/access";
import { isPageAllowed } from "@/lib/user-access";
import { cn } from "@/lib/utils";

export type { AnalisesView };

const SIDENAV_PIN_STORAGE_KEY = "latam:sidenav-pinned";

function readInitialPinned(fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(SIDENAV_PIN_STORAGE_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    // Ignore storage errors (private mode / restricted environments).
  }
  return fallback;
}

type Props = {
  email: string;
  activeTab?: PainelTab | undefined;
  onSelectTab?: ((tab: PainelTab) => void) | undefined;
  activeAnalisesView?: AnalisesView | undefined;
  onSelectAnalisesView?: ((view: AnalisesView) => void) | undefined;
  defaultPinned?: boolean | undefined;
  children: ReactNode;
};

export function AppShell({
  email,
  activeTab,
  onSelectTab,
  activeAnalisesView,
  onSelectAnalisesView,
  defaultPinned = false,
  children,
}: Props) {
  const { user, profile } = AuthenticatedRoute.useRouteContext();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [pinned, setPinned] = useState<boolean>(() => readInitialPinned(defaultPinned));
  const [mobileOpen, setMobileOpen] = useState(false);

  const { permissions, isLoading: permissionsLoading } = useUserPermissions(user?.id);
  const permissionsLoaded = !user?.id || !permissionsLoading;

  const role: AppRole | null = profile?.role ?? null;
  const isAdmin = role === "admin";
  const canViewPainel = isAdmin || isPageAllowed(permissions, "painel");
  const canViewAnalises = isAdmin || isPageAllowed(permissions, "analises");

  const allowed = isAllowedEmail(email);
  const { displayName } = getUserIdentity(profile?.full_name, email);
  const rawAvatar = user?.user_metadata?.["avatar_url"];
  const avatarUrl = typeof rawAvatar === "string" ? rawAvatar.trim() : "";

  const onPainelRoute = location.pathname === "/painel";
  const onAnalisesRoute = location.pathname.startsWith("/analises");

  useEffect(() => {
    if (!permissionsLoaded || isAdmin) return;
    const pathname = location.pathname;
    if (pathname.startsWith("/painel") && !canViewPainel) {
      void navigate({ to: "/conta" });
    } else if (pathname.startsWith("/analises") && !canViewAnalises) {
      void navigate({ to: "/conta" });
    }
  }, [permissionsLoaded, isAdmin, canViewPainel, canViewAnalises, location.pathname, navigate]);

  const handlePinnedChange = (next: boolean) => {
    setPinned(next);
    try {
      window.localStorage.setItem(SIDENAV_PIN_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage errors.
    }
  };

  const handleAvatarClick = () => {
    void navigate({ to: "/conta" });
  };

  const handleNavigateRootPainel = () => {
    void navigate({ to: "/painel", search: {} });
  };

  const handleTabClick = (tab: PainelTab) => {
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
  };

  const handleAnalisesViewClick = (view: AnalisesView) => {
    if (onAnalisesRoute && onSelectAnalisesView) {
      onSelectAnalisesView(view);
    }
    void navigate({
      to: "/analises",
      search: { view },
    });
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-clip md:flex-row md:items-start">
      <SideNav
        displayName={displayName}
        email={email}
        avatarUrl={avatarUrl}
        role={role}
        allowed={allowed}
        canViewPainel={canViewPainel}
        canViewAnalises={canViewAnalises}
        onPainelRoute={onPainelRoute}
        onAnalisesRoute={onAnalisesRoute}
        activeTab={activeTab}
        activeAnalisesView={activeAnalisesView}
        onSelectTab={handleTabClick}
        onSelectAnalisesView={handleAnalisesViewClick}
        onNavigateRootPainel={handleNavigateRootPainel}
        onAvatarClick={handleAvatarClick}
        onSignOut={() => void signOutEverywhere(queryClient)}
        pinned={pinned}
        onPinnedChange={handlePinnedChange}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <main
        className={cn(
          "min-w-0 flex-1 px-3 pt-16 pb-6 transition-[padding] duration-200 ease-out motion-reduce:transition-none md:pt-5 md:pr-5",
          pinned ? "md:pl-[18.25rem]" : "md:pl-[6.25rem]",
        )}
      >
        {children}
      </main>
    </div>
  );
}