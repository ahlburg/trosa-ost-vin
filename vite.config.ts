import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

// Standard: bygg för Cloudflare. Vercel och Netlify väljs automatiskt när bygget körs där.
// Vill du tvinga ett annat mål, sätt NITRO_PRESET, t.ex. "vercel", "netlify" eller "node-server".
const preset = process.env["NITRO_PRESET"];

export default defineConfig(({ command }) => ({
  server: { port: 8080 },
  resolve: {
    alias: { "@": `${process.cwd()}/src` },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Server-ingången i src/server.ts fångar fel vid serverrendering.
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    ...(command === "build"
      ? [nitro({ defaultPreset: "cloudflare-module", ...(preset ? { preset } : {}), cloudflare: { nodeCompat: true, deployConfig: true, wrangler: { keep_vars: true } } })]
      : []),
    viteReact(),
  ],
}));
