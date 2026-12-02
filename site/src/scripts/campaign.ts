// A visit's campaign tags (utm_*, click ids) kept for the visit and copied onto the signup
// links (lib/utm.ts), so the signup page's pageview keeps the campaign that brought the visitor.
import { campaignParams, carried, withCampaign, isSignupLink } from "@/lib/utm";

const KEY = "madar-utm";

export function initCampaign(doc: Document = document, search: string = location.search, store: Pick<Storage, "getItem" | "setItem"> | null = safeStorage()): void {
  let stored: string | null = null;
  try {
    stored = store?.getItem(KEY) ?? null;
  } catch {} // storage blocked: this page's own tags only
  const { carry, store: keep } = carried(campaignParams(search), stored);
  try {
    if (keep) store?.setItem(KEY, keep);
  } catch {}
  if (!carry) return;
  for (const a of doc.querySelectorAll<HTMLAnchorElement>("a[href]")) if (isSignupLink(a.href)) a.href = withCampaign(a.href, carry);
}

function safeStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}
