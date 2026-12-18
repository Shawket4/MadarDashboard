// Separate build for the standalone public loyalty app (loyalty.madar-pos.cloud).
//
// Same isolation as the ordering and reservations apps, for the same reason: a
// public origin that anyone can reach by scanning a QR on a counter should not
// be able to load admin code, and must not share cookies or localStorage with
// the dashboard. No TanStack file-router plugin (this app has a hand-built,
// code-based router with only the public loyalty routes) and its own output dir,
// so the deployed bundle contains zero admin/dashboard code.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import compression from "vite-plugin-compression";
import { constants as zlibConstants } from "node:zlib";
import { noDocsInTheBundle } from "./vite/no-docs-in-the-bundle.ts";
import { preloadMotion } from "./vite/preload-motion.ts";
import { preloadRules } from "./vite/preload-rules.ts";
import { dropExpectedToastSplitLog } from "./vite/public-bundle-logs.ts";
import { zodJitless } from "./vite/zod-jitless.ts";

export default defineConfig({
  // The toast library loads on the first toast; pre-bundle it so dev does not reload then.
  optimizeDeps: { include: ["sileo", "motion/react"] },
  plugins: [
    // `public/` is copied verbatim, so a README beside an asset ships with it.
    noDocsInTheBundle(),
    // GSAP downloads with the HTML (still a lazy chunk): motion is ready at once.
    preloadMotion(),
    // The rules' wasm downloads with the HTML, not after the entry has run.
    preloadRules(),
    zodJitless(),
    // Moving to @vitejs/plugin-react (oxc) is a separate change to evaluate; this only silences the recommendation, not a warning about our code.
    react({ disableOxcRecommendation: true }),
    tailwindcss(),
    // Dev-only: the entry is loyalty.html (not index.html), so serve it for
    // every navigation in `vite` dev (SPA fallback). No effect on build.
    {
      name: "loyalty-spa-fallback",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.headers.accept?.includes("text/html")) req.url = "/loyalty.html";
          next();
        });
      },
    },
    compression({
      algorithm: "brotliCompress",
      ext: ".br",
      threshold: 1024,
      deleteOriginFile: false,
      filter: /\.(js|mjs|json|css|html|wasm)$/i, // the default list, plus the rules' wasm
      compressionOptions: {
        params: {
          [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
          [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
        },
      },
    }),
    compression({ algorithm: "gzip", ext: ".gz", threshold: 1024, deleteOriginFile: false, filter: /\.(js|mjs|json|css|html|wasm)$/i, compressionOptions: { level: 9 } }),
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src"), "@shared": path.resolve(import.meta.dirname, "./shared") },
  },
  build: {
    outDir: "dist-loyalty",
    emptyOutDir: true,
    sourcemap: false,
    // Size budget in kB: the largest chunk is 923.80 kB today; 950 rounded up to the next 50, plus 10%.
    // Growing past it fails the strict build in CI (scripts/build-strict.mjs): raise it on purpose or split.
    chunkSizeWarningLimit: 1045,
    rollupOptions: {
      onLog: dropExpectedToastSplitLog,
      input: path.resolve(import.meta.dirname, "loyalty.html"),
    },
  },
});
