// Who may read the dashboard data. Enforced on the server in painel-data.functions.ts;
// the client uses the same rule only to show a friendly "no access" screen.
export const ALLOWED_EMAIL_DOMAINS = ["konecta.com"];

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const at = email.lastIndexOf("@");
  if (at < 1) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}
