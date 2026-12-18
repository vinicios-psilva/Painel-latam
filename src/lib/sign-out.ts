import type { QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";


function clearBrowserArtifacts(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignora falha de acesso ao sessionStorage
  }
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("latam_user_permissions_")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
}

export async function signOutEverywhere(queryClient: QueryClient) {
  await queryClient.cancelQueries();
  queryClient.clear();
  clearBrowserArtifacts();
  await supabase.auth.signOut();
  // Full reload clears the dashboard engine and its in-memory records.
  window.location.replace("/auth");
}