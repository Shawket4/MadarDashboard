/**
 * Which link is worth fetching ahead of a click: another page of this site. Not the page
 * you are on (or a # on it), another site, a file, or mailto: and tel:. Pure;
 * scripts/prefetch.ts adds the <link rel="prefetch">.
 */
export function prefetchTarget(href: string, here: string): string | null {
  let url: URL;
  let now: URL;
  try {
    now = new URL(here);
    url = new URL(href, now);
  } catch {
    return null;
  }
  if (!href || url.origin !== now.origin || !/^https?:$/.test(url.protocol)) return null;
  // Pages are folders: an address with a file name (llms.txt, a share card) is not one.
  if (!url.pathname.endsWith("/")) return null;
  if (url.pathname === now.pathname) return null;
  url.hash = "";
  return url.toString();
}
