import "./lib/error-capture";

import handler from "@tanstack/react-start/server-entry";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

function applySecurityHeaders(headers: Headers, pathname: string): void {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

  const isPrivateRoute =
    pathname.startsWith("/painel") ||
    pathname.startsWith("/analises") ||
    pathname.startsWith("/conta");

  if (isPrivateRoute) {
    headers.set("X-Robots-Tag", "noindex, nofollow, noai, noimageai");
  }
}

function withSecurityHeaders(response: Response, requestUrl: string): Response {
  const nextHeaders = new Headers(response.headers);
  let pathname = "/";
  try {
    pathname = new URL(requestUrl).pathname;
  } catch {
    pathname = "/";
  }
  applySecurityHeaders(nextHeaders, pathname);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}

async function normalizeCatastrophicSsrResponse(
  response: Response,
  requestUrl: string,
): Promise<Response> {
  if (response.status < 500) return withSecurityHeaders(response, requestUrl);
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return withSecurityHeaders(response, requestUrl);
  }

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) {
    return withSecurityHeaders(response, requestUrl);
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return withSecurityHeaders(
    new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    }),
    requestUrl,
  );
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request) {
    try {
      const response = await handler.fetch(request);
      return await normalizeCatastrophicSsrResponse(response, request.url);
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        request.url,
      );
    }
  },
};