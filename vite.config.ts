import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import themePlugin from "@replit/vite-plugin-shadcn-theme-json";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const isDemo = process.env.VITE_DEMO_MODE === "true";

// The demo makes no request to another site, so its page leaves out the Replit badge script
const withoutReplitScript: Plugin = {
  name: "without-replit-script",
  transformIndexHtml: (html) => html.replace(/\s*<!-- This script injects a replit badge[^]*?<\/script>/, ""),
};

export default defineConfig({
  // The website serves the demo at this path
  base: isDemo ? "/apps/musicmate/" : "/",
  plugins: [
    react(),
    runtimeErrorOverlay(),
    themePlugin(),
    ...(isDemo ? [withoutReplitScript] : []),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
});
