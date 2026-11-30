import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type CachedProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "gestor" | "analista";
  manager_id: string | null;
};

let cachedProfile: { userId: string; data: CachedProfile | null; at: number } | null = null;
const PROFILE_CACHE_TTL_MS = 60_000;

async function resolveAuthenticatedUser() {
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session?.user) {
    return sessionData.session.user;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return data.user;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const user = await resolveAuthenticatedUser();
    if (!user) {
      const cleanHref = (location.href || "/painel").split("#")[0] || "/painel";
      throw redirect({
        to: "/auth",
        search: { redirect: cleanHref.startsWith("/") ? cleanHref : "/painel" },
      });
    }

    const now = Date.now();
    let profile: CachedProfile | null = null;

    if (
      cachedProfile &&
      cachedProfile.userId === user.id &&
      now - cachedProfile.at < PROFILE_CACHE_TTL_MS
    ) {
      profile = cachedProfile.data;
    } else {
      const { data: profData } = await supabase
        .from("profiles")
        .select("id, email, full_name, role, manager_id")
        .eq("id", user.id)
        .maybeSingle();

      profile = (profData as CachedProfile | null) ?? null;
      cachedProfile = { userId: user.id, data: profile, at: now };
    }

    return {
      user,
      profile,
    };
  },
  component: () => <Outlet />,
});