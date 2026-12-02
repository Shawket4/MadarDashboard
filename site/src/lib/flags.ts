/**
 * The site's build-time switches. One so far: whether the Free plan is on the site.
 *
 *   PUBLIC_SHOW_FREE=true   (or not set)  Madar Free is shown: its pages, its links, its copy.
 *   PUBLIC_SHOW_FREE=false                it is hidden completely, in both languages: the Free
 *                                         pages are not built, nothing links to or mentions
 *                                         the Free plan, and it is in no sitemap, JSON-LD,
 *                                         share card or offline archive.
 * Anything else stops the build, saying so: a typo must never decide what the site sells.
 *
 * This module is the only place the variable is read. It is read from the environment of
 * the build (`PUBLIC_SHOW_FREE=false npm run build`; .github/workflows/deploy.yml sets it
 * for production), so it is for build-time code only: pages, the registry, the copy, the
 * build's scripts. Nothing in src/scripts (the browser) may import it (scripts/lint.mjs).
 * What counts as Free copy, for the checks: lib/free-markers.ts.
 */
export const FREE_ENV = "PUBLIC_SHOW_FREE";

/** The switch's value: unset (or empty) shows Free; "true" and "false" say so; anything else is an error. */
export function parseShowFree(value: string | undefined): boolean {
  const v = (value ?? "").trim();
  if (v === "" || v === "true") return true;
  if (v === "false") return false;
  throw new Error(`${FREE_ENV} must be "true" or "false" (or not set, which shows the Free plan); it is ${JSON.stringify(value)}`);
}

/** Whether the Free plan is on the site in this build. */
export const SHOW_FREE: boolean = parseShowFree(process.env[FREE_ENV]);

/** One thing when Free is shown, another when it is hidden (a line of copy, a list). */
export const whenFree = <T>(shown: T, hidden: T): T => (SHOW_FREE ? shown : hidden);
