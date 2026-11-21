import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAllowedEmail, canUsePeriodFilter, type AppRole } from "@/lib/access";

export const PAINEL_DATASET_NAMES = ["filterOptions", "npsData", "fcrData", "quartisData"] as const;
export const FORBIDDEN_MESSAGE = "FORBIDDEN_EMAIL_DOMAIN";

export const getPainelDataset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ name: z.enum(PAINEL_DATASET_NAMES) }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    if (!isAllowedEmail(email)) {
      throw new Error(FORBIDDEN_MESSAGE);
    }

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("role, manager_id")
      .eq("id", context.userId)
      .single();

    const userRole: AppRole = profile?.role ?? "analista";
    const allowPeriodFilter = canUsePeriodFilter(userRole);

    const { readPainelDataset } = await import("@/server/painel-data.server");
    return {
      json: readPainelDataset(data.name),
      access: {
        role: userRole,
        managerId: profile?.manager_id ?? null,
        canUsePeriodFilter: allowPeriodFilter,
      },
    };
  });