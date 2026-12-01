import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface AuthSessionState {
  session: Session | null;
  user: User | null;
}

export async function getAuthSession(): Promise<AuthSessionState> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    return { session: null, user: null };
  }

  return {
    session,
    user: session?.user ?? null,
  };
}