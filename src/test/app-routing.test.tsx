import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import type { AuthSessionState } from "@/lib/auth-session";
import { routeTree } from "@/routeTree.gen";

const initialAuth: AuthSessionState = {
  session: null,
  user: null,
};

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({
      routeTree,
      context: {
        queryClient: new QueryClient(),
        auth: initialAuth,
      },
    });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("preserva todas as rotas autenticadas consumidas pelo SideNav", () => {
    const router = createRouter({
      routeTree,
      context: {
        queryClient: new QueryClient(),
        auth: initialAuth,
      },
    });

    for (const path of ["/painel", "/analises", "/conta"]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});