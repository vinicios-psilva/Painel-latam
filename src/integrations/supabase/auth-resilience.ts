import type { AuthChangeEvent } from "@supabase/supabase-js";
import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isAuthRefreshError } from "@/lib/security";

let recoveryInFlight: Promise<void> | null = null;

function clearSupabaseAuthStorage() {
  if (typeof window === "undefined") return;

  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && (key.startsWith("sb-") || key.includes("supabase.auth"))) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        storage.removeItem(key);
      }
    } catch {
      // Ignora bloqueio de storage em modo restrito
    }
  }
}

export async function recoverFromInvalidRefreshToken(
  queryClient?: QueryClient,
  redirectTo = "/auth",
): Promise<void> {
  if (recoveryInFlight) return recoveryInFlight;

  recoveryInFlight = (async () => {
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Continua para limpeza manual mesmo se o endpoint retornar 400
    }

    clearSupabaseAuthStorage();
    queryClient?.clear();

    if (typeof window !== "undefined") {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      if (!window.location.pathname.startsWith("/auth")) {
        const target = `${redirectTo}?reason=session_expired&next=${encodeURIComponent(currentPath)}`;
        window.location.replace(target);
      }
    }
  })().finally(() => {
    recoveryInFlight = null;
  });

  return recoveryInFlight;
}

export function attachAuthErrorListeners(queryClient?: QueryClient): () => void {
  const { data } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session) => {
    const eventName = String(event);
    if (
      eventName === "TOKEN_REFRESH_FAILED" ||
      (event === "SIGNED_OUT" && !session)
    ) {
      clearSupabaseAuthStorage();
    }
  });

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (isAuthRefreshError(event.reason)) {
      event.preventDefault();
      void recoverFromInvalidRefreshToken(queryClient);
    }
  };

  window.addEventListener("unhandledrejection", onUnhandledRejection);

  return () => {
    data.subscription.unsubscribe();
    window.removeEventListener("unhandledrejection", onUnhandledRejection);
  };
}