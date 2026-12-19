import { getGetAccountingSettingsQueryOptions } from "@/data/api/generated/api";
import type { RoutePrefetchMap } from "@/lib/route-prefetch";

/**
 * Sidebar/palette intent prefetch for the accounting area (Release D3). Every
 * accounting page first reads the books' settings (`useAccountingSettings` in
 * `features/accounting/parts.tsx`: set up or not, posted through), with the
 * same key the page uses; each page's own report keys on filters it reads from
 * its search, so the settings are what is worth warming.
 */
const settings: RoutePrefetchMap[string] = (qc, { orgId }) => {
  if (orgId) void qc.prefetchQuery(getGetAccountingSettingsQueryOptions(orgId));
};

export const routes: RoutePrefetchMap = {
  "/accounting/journal": settings,
  "/accounting/ledger": settings,
  "/accounting/statements": settings,
  "/accounting/accounts": settings,
  "/settings/accounting": settings,
};
