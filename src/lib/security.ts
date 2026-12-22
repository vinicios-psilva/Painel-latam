const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;

export function sanitizeSearchId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return SAFE_ID_REGEX.test(trimmed) ? trimmed : null;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isAuthRefreshError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message?: unknown }).message ?? "")
        : String(err ?? "");
  const normalized = msg.toLowerCase();
  return (
    normalized.includes("refresh_token") ||
    normalized.includes("invalid refresh token") ||
    normalized.includes("jwt expired")
  );
}