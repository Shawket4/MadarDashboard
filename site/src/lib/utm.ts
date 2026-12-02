/**
 * A visit's campaign tags (utm_*, and Meta's and Google's click ids), carried onto the
 * signup links so the signup page's pageview keeps the campaign that brought the visitor,
 * even after they browse a few pages first. Pure; scripts/campaign.ts applies it.
 */
const TAG = /^(utm_\w+|fbclid|gclid)$/;

/** The campaign tags of a page's query string, as a query string ("" when there are none). */
export function campaignParams(search: string): string {
  return new URLSearchParams([...new URLSearchParams(search)].filter(([k]) => TAG.test(k))).toString();
}

/** `href` with the carried tags added (a tag the link already has is replaced). */
export function withCampaign(href: string, carry: string): string {
  if (!carry) return href;
  const url = new URL(href);
  for (const [k, v] of new URLSearchParams(carry)) url.searchParams.set(k, v);
  return url.toString();
}

/** What to carry on this page, and what to remember for the next: this page's tags win. */
export function carried(here: string, stored: string | null): { carry: string; store: string | null } {
  return here ? { carry: here, store: here } : { carry: stored ?? "", store: null };
}

/** A link to the dashboard's self sign-up (the one kind of link the tags are copied onto). */
export function isSignupLink(href: string): boolean {
  try {
    const url = new URL(href);
    return url.protocol === "https:" && url.hostname === "madar-pos.cloud" && url.pathname === "/signup";
  } catch {
    return false;
  }
}
