import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, manager_id")
      .eq("id", data.user.id)
      .single();

    return {
      user: data.user,
      profile: profile ?? null,
    };
  },
  component: () => <Outlet />,
});