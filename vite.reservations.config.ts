// Separate build for the standalone public reservations app (reservations.madar-pos.cloud).
// Distinct from vite.config.ts: NO TanStack file-router plugin (this app uses a
// hand-built, code-based router with ONLY the public booking routes), and a
// separate output dir so the deployed bundle contains zero admin/dashboard code.
//
// Same isolation as the ordering app, for the same reason: a public origin that
// anyone can reach should not be able to load admin code, and must not share
// cookies or localStorage with the dashboard.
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
import { shopEntry } from "./vite/page-head.ts";

// Where this build will be mounted.
//
// The same bundle has to serve two places: the root of its own hostname, and a
// sub-path on a shop's own hostname (`drops.madar-pos.cloud/order`). A base is
// baked into every asset URL at build time and there is only one of it, so this
// is built twice rather than made clever at runtime — the alternatives were a
// `<base href>` injected per mount, which re-anchors every relative URL in the
// document including the router's, and relative asset paths, which break the
// moment a route has depth. Both of those fail in production and pass locally.
//
// `MADAR_MOUNT=/book/` selects the shop build; unset is the standalone host.
const mount = process.env.MADAR_MOUNT ?? "/";

export default defineConfig({
  base: mount,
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
    // A shop build's page has no fixed address; the tenant shell writes it.
    shopEntry(mount),
    // Moving to @vitejs/plugin-react (oxc) is a separate change to evaluate; this only silences the recommendation, not a warning about our code.
    react({ disableOxcRecommendation: true }),
    tailwindcss(),
    // Dev-only: the entry is order.html (not index.html), so serve it for every
    // navigation in `vite` dev (SPA fallback). No effect on build or preview.
    {
      name: "reservations-spa-fallback",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.headers.accept?.includes("text/html")) req.url = "/reservations.html";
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
    outDir: mount === "/" ? "dist-reservations" : "dist-reservations-shop",
    emptyOutDir: true,
    sourcemap: false,
    // Size budget in kB: the largest chunk is 687.82 kB today; 700 rounded up to the next 50, plus 10%.
    // Growing past it fails the strict build in CI (scripts/build-strict.mjs): raise it on purpose or split.
    chunkSizeWarningLimit: 770,
    rollupOptions: {
      onLog: dropExpectedToastSplitLog,
      input: path.resolve(import.meta.dirname, "reservations.html"),
    },
  },
});
