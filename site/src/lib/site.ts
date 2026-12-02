/**
 * Contact and link facts for the site: one place to change them. (The pages themselves:
 * lib/pages.ts, re-exported here so a component has one import.) Pure.
 */
import { type Lang, type PageKey } from "./pages";
import { APPS, APP_KEYS } from "@shared/apps";

export { type Lang, type PageKey, LANGS, pageHref, otherLang, switchHref, isEnglishOnly, langsOf, dirOf, alternates } from "./pages";
export { APPS, APP_KEYS, DOWNLOADS_URL, downloadsHref, isLive, type AppKey } from "@shared/apps";

export const SITE_URL = "https://get.madar-pos.cloud";
/** The dashboard merchants log in to. */
export const DASHBOARD_URL = "https://madar-pos.cloud";
export const LEGAL_URL = "https://legal.madar-pos.cloud";

export const PHONE_DISPLAY = "+20 121 111 6899";
export const PHONE_E164 = "+201211116899";
export const PHONE_HREF = `tel:${PHONE_E164}`;
export const EMAIL = "shawket.4@icloud.com";
export const EMAIL_HREF = `mailto:${EMAIL}`;
export const INSTAGRAM = "https://www.instagram.com/madar.cloud/";
export const INSTAGRAM_HANDLE = "@madar.cloud";
export const FACEBOOK = "https://www.facebook.com/profile.php?id=61591636403380";
export const FACEBOOK_NAME = "Madar - مدار";

/** Every store listing there is, for the organisation's `sameAs`. */
export const STORE_URLS: string[] = APP_KEYS.flatMap((k): (string | null)[] => [APPS[k].appStore, APPS[k].googlePlay]).filter((u): u is string => typeof u === "string");

/** Self-signup for the Free plan, in the page's language (the dashboard reads `?lang=`). */
export const signupHref = (lang: Lang): string => `${DASHBOARD_URL}/signup?lang=${lang}`;

/** WhatsApp click-to-chat on Madar's number, with no message. */
export const WHATSAPP_URL = `https://wa.me/${PHONE_E164.replace("+", "")}`;
/** The message a chat opens with when a page gives none. */
const WA_TEXT: Record<Lang, string> = {
  en: "Hi Madar, I run a café and I'd like to hear about the free first month.",
  ar: "أهلًا مدار، عندي كافيه وحابب أعرف أكتر عن أول شهر المجاني.",
};
/** WhatsApp click-to-chat, prefilled in the page's language (or with `text`). */
export const whatsappHref = (lang: Lang, text: string = WA_TEXT[lang]): string => `${WHATSAPP_URL}?text=${encodeURIComponent(text)}`;

export const absoluteUrl = (path: string): string => new URL(path, SITE_URL).toString();

const LEGAL_DOCS = { terms: "terms-of-service.html", privacy: "privacy-policy.html" } as const;
export const legalHref = (doc: keyof typeof LEGAL_DOCS): string => `${LEGAL_URL}/${LEGAL_DOCS[doc]}`;

/**
 * A page's share card (public/og/<lang>-<page>.jpg, made by scripts/og.mjs), or the home
 * page's when it has none of its own. `cards`: the file names there are. A language with no
 * home card is an error: every page would share a broken image.
 */
export function ogImagePath(lang: Lang, page: PageKey | "notFound", cards: ReadonlySet<string>): string {
  const own = `${lang}-${page}.jpg`;
  const home = `${lang}-home.jpg`;
  if (page !== "notFound" && cards.has(own)) return `/og/${own}`;
  if (!cards.has(home)) throw new Error(`no share card public/og/${home}: run npm run og`);
  return `/og/${home}`;
}
