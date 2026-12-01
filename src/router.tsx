import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import type { AuthSessionState } from "@/lib/auth-session";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();
  const initialAuth: AuthSessionState = {
    session: null,
    user: null,
  };

  const router = createRouter({
    routeTree,
    context: {
      queryClient,
      auth: initialAuth,
    },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};