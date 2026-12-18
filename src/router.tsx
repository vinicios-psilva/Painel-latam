import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import type { AuthSessionState } from "@/lib/auth-session";

export const getRouter = () => {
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
    defaultPreloadStaleTime: 0,
  });

  return router;
};