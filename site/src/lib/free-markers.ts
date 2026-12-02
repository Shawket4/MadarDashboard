/**
 * What counts as the Free plan on the site, for the checks: with Free hidden
 * (PUBLIC_SHOW_FREE=false, lib/flags.ts), none of this may be in the build.
 *  - FREE_KEYS: the copy that is the Free plan's own (src/i18n/en.ts, ar.ts). Only pages and
 *    sections that are left out while Free is hidden may read these.
 *  - freeLeaks(): the phrases and addresses that mean the Free plan, in either language.
 *    `npm run verify` runs it over every built page, Markdown copy, llms.txt, the sitemap
 *    and the offline archive's list when Free is hidden, and tests/lib/free-markers.test.ts
 *    over every line of copy outside FREE_KEYS: a new line that names the Free plan must
 *    either live under a Free key or have a wording for when Free is hidden (whenFree).
 * The paid plans' free first month is NOT the Free plan, and neither is a free reward.
 * Pure, no imports.
 */
export const FREE_KEYS: readonly string[] = [
  "meta.free", // the Free page's title and description
  "nav.free", // its name in the header and the footer
  "hero.freeLink", // the home hero's line to it
  "pricing.freePlan", // the Madar Free band (pricing, features)
  "freePage", // the Free page itself, and its front door
  "footer.signup", // "Sign up free"
  "foodics", // the Foodics walkthrough: it starts with the free sign-up
];

/** Whether a copy key (its path) is the Free plan's own. */
export const isFreeKey = (path: string): boolean => FREE_KEYS.some((k) => path === k || path.startsWith(`${k}.`) || path.startsWith(`${k}[`));

/** The Free plan, named: each with what it is, for the report. */
const PHRASES: readonly [RegExp, string][] = [
  [/Madar Free/i, "Madar Free"],
  [/free (Madar )?plan/i, "free plan"],
  [/free account/i, "free account"],
  [/sign up free/i, "sign up free"],
  [/free forever|free, for good|start(?:ing)? free/i, "free for good"],
  [/(^|[^\w.])0 EGP\b/, "0 EGP"],
  [/(^|\s)Free (is|runs|has|isn't|ends)\b/, "Free, the plan"],
  [/مدار المجاني|المجانية|باقة مجانية|حسابك المجاني|(على|في|للـ?|من) ?المجاني(?! ?\S*شهر)/, "الباقة المجانية"],
  [/سجّل ببلاش|صفر جنيه/, "ببلاش"],
  [/(^|["'\s(=>])(https?:\/\/[^\s"'<>]*)?\/free\/(en\/|ar\/)?(?=$|["'\s)<#?]|index)/, "a Free page's address"],
  [/\/signup\b/, "the self sign-up"],
];

/** What in `text` names the Free plan (empty when nothing does). */
export function freeLeaks(text: string): string[] {
  return PHRASES.filter(([re]) => re.test(text)).map(([, what]) => what);
}
