import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export const ALLOWED_EMAIL_DOMAINS = ["konecta.com"];

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const at = email.lastIndexOf("@");
  if (at < 1) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}

const ROLE_WEIGHT: Record<AppRole, number> = {
  analista: 1,
  gestor: 2,
  admin: 3,
};

export function hasMinRole(
  userRole: AppRole | null | undefined,
  minRole: AppRole,
): boolean {
  if (!userRole) return false;
  return ROLE_WEIGHT[userRole] >= ROLE_WEIGHT[minRole];
}

export function canUsePeriodFilter(
  userRole: AppRole | null | undefined,
): boolean {
  return hasMinRole(userRole, "gestor");
}

export function canUseFilters(
  userRole: AppRole | null | undefined,
): boolean {
  return hasMinRole(userRole, "gestor");
}
