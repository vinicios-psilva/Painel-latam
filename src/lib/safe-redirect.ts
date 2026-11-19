/** Accepts only same-origin relative paths; anything else falls back to the dashboard. */
export function safeRedirectPath(value: unknown, fallback = "/painel"): string {
  if (typeof value !== "string") return fallback;
  let path = value;
  try {
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      if (typeof window === "undefined" || url.origin !== window.location.origin) return fallback;
      path = url.pathname + url.search + url.hash;
    }
  } catch {
    return fallback;
  }
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/auth")) return fallback;
  return path;
}
