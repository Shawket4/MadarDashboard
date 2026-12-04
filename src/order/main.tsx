// Standalone customer ordering app — served on its OWN origin (order.madar-pos.cloud),
// completely separate from the management dashboard for security: a different bundle
// (no admin code is shipped here), a different origin (no shared cookies / localStorage
// / auth token), and a tighter CSP at the edge.
//
// URL scheme (path-based org + branch):
//   /                      — landing (scan a QR)
//   /<orgId>               — org-level: customer picks a branch
//   /<orgId>/<branchId>    — branch pre-selected (QR deep link), +search: channel, table,
//                            preview, place_name, floor, unit_number
//   /track/<id>            — public order tracking
//   /now/<memberToken>     — "Order now" from a loyalty card: the same flow, opened
//                            knowing who is ordering (+search: branch, channel)
//   /order/<orgId>         — back-compat alias (tracking page links here)
//   /menu                  — the shop's read-only menu (its own hostname): the
//                            same page in browse mode, +search: branch
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  RouterProvider,
  createRouter,
  createRootRoute,
  createRoute,
  Outlet,
} from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { z } from "zod";

import { orderSearchSchema } from "./search";

// Self-hosted fonts (work offline in Tauri).
//
// ONE SUPERFAMILY. The Arabic cut leads and carries Latin too, so a bilingual
// row sits on one skeleton instead of two faces meeting in the middle of it;
// the Latin cut backs it up, and the mono carries every figure so columns of
// money and ids line up. Four static weights — 400/500/600/700 — which is the
// whole of what the interface uses.
//
// LATIN AND ARABIC SUBSETS ONLY. The bare `400.css` entries pull Cyrillic,
// Greek and Vietnamese as well, which is most of a megabyte this product has no
// text for — and it is downloaded on a phone, on a counter, over whatever
// connection the shop has.
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "@fontsource/ibm-plex-sans-arabic/latin-400.css";
import "@fontsource/ibm-plex-sans-arabic/latin-500.css";
import "@fontsource/ibm-plex-sans-arabic/latin-600.css";
import "@fontsource/ibm-plex-sans-arabic/latin-700.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";

import "@/styles/globals.css";
import { bootMotion } from "@/lib/motion";

// Customer surface: the brand register, where the primary is Madar teal.
document.documentElement.classList.add("brand-surface");

// Side effects: i18n + RTL and the theme class. NOTE: the admin auth/app stores are
// intentionally NOT imported — this origin never holds a session.
import { i18nReady } from "@/i18n";
import { initPublicTheme } from "@/features/public-shell/use-public-theme";
import { Toaster } from "@/components/ui/toast";

import { queryClient } from "@/data/api/query";
import { initRules } from "@/lib/rules";
import * as rulesWasm from "@/lib/rules/wasm/public/madar_web.js";
import { PublicOrderingPage } from "@/features/public-ordering/public-ordering-page";
import { TableOrderingPage } from "@/features/public-ordering/table-ordering-page";
import { useHostOrg } from "@/features/public-shell/use-brand";
import { ScanToOrder } from "@/features/public-ordering/scan-to-order";
import { FlowTrackingPage } from "@/features/order-tracking/flow-tracking-page";
import { OrderTrackingPage } from "@/features/order-tracking/tracking-page";
import { OrderNowPage } from "@/features/public-ordering/order-now/order-now-page";

// LIGHT unless this visitor chose otherwise on this shop — not the device's
// preference. A storefront should look the same to every customer.
initPublicTheme();
bootMotion();


const rootRoute = createRootRoute({ component: () => <Outlet /> });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: orderSearchSchema,
  // On a shop's own hostname this is that shop's menu. The URL carries no org
  // id there — the hostname is the id — so it is looked up once and the same
  // page renders as if it had been in the path all along.
  component: function Index() {
    const { orgId, resolving } = useHostOrg();
    const s = indexRoute.useSearch();
    // The code on a table answers everything the delivery flow would ask, so
    // it gets its own page rather than a fifth mode inside that one. It needs
    // no org either: the table names its own branch, and the branch its shop.
    if (s.table) return <TableOrderingPage tableId={s.table} />;
    if (resolving) return null;
    if (!orgId) return <ScanToOrder />;
    return (
      <PublicOrderingPage
        orgId={orgId}
        branch={s.branch}
        channel={s.channel}
        preview={s.preview}
        prefillPlaceName={s.place_name}
        prefillFloor={s.floor}
        prefillUnitNumber={s.unit_number}
      />
    );
  },
});

// The digital menu: a link-in-bio or a table card that shows the menu without
// asking anything first. It is the ordering page in browse mode — one menu
// surface, not a second copy — and on a shop that takes online orders its
// banner offers the way into an order.
const menuRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/menu",
  validateSearch: z.object({ branch: z.string().optional() }),
  component: function Menu() {
    const { orgId, resolving } = useHostOrg();
    const s = menuRoute.useSearch();
    if (resolving) return null;
    if (!orgId) return <ScanToOrder />;
    return <PublicOrderingPage orgId={orgId} branch={s.branch} preview menuMode />;
  },
});

const trackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/track/$id",
  validateSearch: z.object({ est: z.number().optional() }),
  component: function Track() {
    const { id } = trackRoute.useParams();
    const { est } = trackRoute.useSearch();
    return <OrderTrackingPage id={id} estimate={est ?? null} />;
  },
});

// The address a receipt's order-tracking QR holds (the order flow). The fixed
// `o` segment ranks above `/track/$id`, the online order's own tracking page.
const flowTrackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/track/o/$token",
  component: function FlowTrack() {
    const { token } = flowTrackRoute.useParams();
    return <FlowTrackingPage token={token} />;
  },
});

// "Order now" from a loyalty card. The token is the card's, so the page says
// nothing a stranger could use until this device has proved the phone.
const nowRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/now/$token",
  validateSearch: orderSearchSchema,
  component: function OrderNow() {
    const { token } = nowRoute.useParams();
    const s = nowRoute.useSearch();
    return <OrderNowPage token={token} branch={s.branch} channel={s.channel} preview={s.preview} />;
  },
});

// Back-compat: the tracking page links to "/order/$orgId". Render the org-level page.
const orderCompatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/order/$orgId",
  validateSearch: orderSearchSchema,
  component: function OrderCompat() {
    const { orgId } = orderCompatRoute.useParams();
    const s = orderCompatRoute.useSearch();
    // A table's code on our own generic host lands here (`/order/<org>?table=`),
    // and means the same thing it means on a shop's own hostname.
    if (s.table) return <TableOrderingPage tableId={s.table} />;
    return (
      <PublicOrderingPage
        orgId={orgId}
        branch={s.branch}
        channel={s.channel}
        preview={s.preview}
        prefillPlaceName={s.place_name}
        prefillFloor={s.floor}
        prefillUnitNumber={s.unit_number}
      />
    );
  },
});

const orgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$orgId",
  validateSearch: orderSearchSchema,
  component: function OrgOrder() {
    const { orgId } = orgRoute.useParams();
    const s = orgRoute.useSearch();
    if (s.table) return <TableOrderingPage tableId={s.table} />;
    return (
      <PublicOrderingPage
        orgId={orgId}
        branch={s.branch}
        channel={s.channel}
        preview={s.preview}
        prefillPlaceName={s.place_name}
        prefillFloor={s.floor}
        prefillUnitNumber={s.unit_number}
      />
    );
  },
});

const branchRoute = createRoute({
  // /$orgId/$branchId — branch fixed by the scanned QR; the selector is hidden.
  getParentRoute: () => rootRoute,
  path: "/$orgId/$branchId",
  validateSearch: orderSearchSchema,
  component: function BranchOrder() {
    const { orgId, branchId } = branchRoute.useParams();
    const s = branchRoute.useSearch();
    return (
      <PublicOrderingPage
        orgId={orgId}
        branch={branchId}
        branchLocked
        channel={s.channel}
        preview={s.preview}
        prefillPlaceName={s.place_name}
        prefillFloor={s.floor}
        prefillUnitNumber={s.unit_number}
      />
    );
  },
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  menuRoute,
  flowTrackRoute,
  trackRoute,
  nowRoute,
  orderCompatRoute,
  orgRoute,
  branchRoute,
]);

const router = createRouter({
  routeTree,
  // Where this bundle is mounted, which is not always the root.
  //
  // On a shop's own hostname the ordering pages are served under a sub-path, so
  // the browser's pathname carries a prefix the routes know nothing about —
  // without this, `/order` would match `/$orgId` and the shop would be told its
  // id is the word "order". Vite writes the build's base here, so the router
  // and the assets can never disagree about where they are.
  basepath: import.meta.env.BASE_URL,
  defaultPreload: "intent",
  scrollRestoration: true,
  // Any unrecognized path falls back to the branded scan-to-order prompt.
  defaultNotFoundComponent: ScanToOrder,
});

function render() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          <Toaster />
      </QueryClientProvider>
    </StrictMode>,
  );
}

// Dev-only mock harness (VITE_MOCK=1): serve curated public data so the ordering
// flow can be previewed/screenshotted without a backend. Tree-shaken from prod.
const mockFlag = (import.meta.env as Record<string, string | undefined>).VITE_MOCK;
// The madar-shared rules (WebAssembly, the public package) and the active
// language's strings load, in parallel, before the first render.
void Promise.all([initRules(rulesWasm), i18nReady]).then(() => {
  if (import.meta.env.DEV && (mockFlag === "1" || mockFlag === "true")) {
    void import("@/data/api/mock/enable-public").then(({ enablePublicMocks }) =>
      enablePublicMocks().then(render),
    );
  } else {
    render();
  }
});
