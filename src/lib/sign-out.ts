import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { clearPainelCache } from "@/lib/painel-cache";
import { recoverFromInvalidRefreshToken } from "@/integrations/supabase/auth-resilience";

export async function signOutEverywhere(queryClient?: QueryClient): Promise<void> {
  await clearPainelCache();
  await recoverFromInvalidRefreshToken(queryClient, "/auth");

  try {
    await supabase.auth.signOut({ scope: "global" });
  } catch {
    // Sessão local já foi limpa
  }
}