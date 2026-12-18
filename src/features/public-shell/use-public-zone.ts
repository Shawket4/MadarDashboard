/**
 * The shop's zone on a public page: once the page knows it, every formatter
 * that reads the active zone (`@/lib/format`'s `getActiveTz`: `fmtDate`,
 * `fmtTime`, …) reads the shop's, never the phone's and never a fixed one
 * (the zone rule; sweep WEB-U3).
 *
 * The public bundles never load the dashboard's app store, where the
 * dashboard keeps its scope's zone: they hold no session and no persisted
 * scope (see `src/loyalty/main.tsx`). So the page registers its zone with
 * `@/lib/format` directly, in memory only, and nothing of one shop's card
 * lingers into another's on the same origin. Until it is known, the formatters
 * read `APP_TZ`, as they always did here.
 *
 * Public bundles only: the dashboard's zone source is its app store.
 */
import { useLayoutEffect, useState } from "react";

import { registerActiveTzSource } from "@/lib/format";

let zone: string | undefined;

/** Make `tz` (an IANA zone) the zone the formatters read. Empty leaves it as it was. */
export function setPublicZone(tz: string | null | undefined): void {
  if (!tz) return;
  zone = tz;
  registerActiveTzSource(() => zone);
}

/**
 * `setPublicZone(tz)` for a page, as soon as `tz` is known; the page renders
 * again in it before the browser paints, so no time is ever shown in the
 * wrong zone.
 */
export function usePublicZone(tz: string | null | undefined): void {
  const [, setShown] = useState<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!tz) return;
    setPublicZone(tz);
    setShown(tz);
  }, [tz]);
}
