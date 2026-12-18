import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    router: { entry: "router.tsx" },
    server: { entry: "server.ts" },
  },
  vite: {
    ssr: {
      noExternal: [
        "@tanstack/react-start",
        "@tanstack/start-server-core",
        "@tanstack/start-client-core",
        "@tanstack/react-router",
      ],
    },
  },
});