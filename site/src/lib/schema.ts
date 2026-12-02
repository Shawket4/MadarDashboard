/**
 * JSON-LD for the site, in one place so every page describes Madar the same way. Pages pass
 * their blocks to BaseLayout (`jsonLd`); BaseLayout always adds the Organization. Blocks
 * link to each other by `@id`. Prices come from the price lists (lib/pricing.ts,
 * lib/rewards.ts), words from the copy. Pure: plain objects out.
 */
import { t, pageLabel } from "@/i18n";
import { type Lang, type PageKey, SITE_URL, absoluteUrl, pageHref, otherLang, EMAIL, PHONE_E164, INSTAGRAM, FACEBOOK, STORE_URLS } from "@/lib/site";
import { PLAN_PRICES, type PlanKey } from "@/lib/pricing";
import { REWARDS, REWARDS_URL, REWARDS_PRICES, REWARDS_TERMS } from "@/lib/rewards";

const ROOT = `${SITE_URL}/`;
export const ORG_ID = `${ROOT}#organization`;
export const WEBSITE_ID = `${ROOT}#website`;
const CONTEXT = "https://schema.org";
const APP = { "@context": CONTEXT, "@type": "SoftwareApplication", applicationCategory: "BusinessApplication" } as const;

export function organization() {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Madar POS",
    alternateName: ["Madar", "مدار"],
    url: ROOT,
    logo: absoluteUrl("/icon-512.png"),
    email: EMAIL,
    address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" },
    contactPoint: [{ "@type": "ContactPoint", telephone: PHONE_E164, email: EMAIL, contactType: "sales", areaServed: "EG", availableLanguage: ["en", "ar"] }],
    sameAs: [INSTAGRAM, FACEBOOK, ...STORE_URLS],
    founder: { "@type": "Person", name: "Shawket Ibrahim", alternateName: "شوكت إبراهيم" },
  };
}

export function website() {
  return { "@context": CONTEXT, "@type": "WebSite", "@id": WEBSITE_ID, name: "Madar POS", alternateName: "مدار", url: ROOT, inLanguage: ["en", "ar"], publisher: { "@id": ORG_ID } };
}

/** The product with its monthly offers (the paid plans, per branch). */
export function softwareApplication(lang: Lang, page: PageKey) {
  const c = t(lang);
  const p = c.pricing;
  return {
    ...APP,
    name: "Madar POS",
    alternateName: "مدار",
    operatingSystem: "iPadOS, Android, Web",
    url: absoluteUrl(pageHref(lang, page)),
    inLanguage: lang,
    description: c.meta.home.description,
    publisher: { "@id": ORG_ID },
    offers: p.plans.map((plan) => ({
      "@type": "Offer",
      name: plan.name,
      price: PLAN_PRICES[plan.key as PlanKey].monthly,
      priceCurrency: "EGP",
      description: `${plan.name}: ${p.termTotal.monthly}, ${p.perBranch}`,
      url: absoluteUrl(pageHref(lang, "pricing")),
    })),
  };
}

/** The Free plan: Madar POS at 0 EGP a month, for good (the Free page). */
export function freeApplication(lang: Lang) {
  const url = absoluteUrl(pageHref(lang, "free"));
  return {
    ...APP,
    name: "Madar Free",
    alternateName: "مدار المجاني",
    operatingSystem: "iPadOS, Android, Web",
    url,
    inLanguage: lang,
    description: t(lang).meta.free.description,
    isAccessibleForFree: true,
    publisher: { "@id": ORG_ID },
    offers: { "@type": "Offer", name: "Madar Free", price: 0, priceCurrency: "EGP", availability: "https://schema.org/InStock", url },
  };
}

/** Rewards by Madar: the wallet stamp card, a web app, with one Offer per billing term. */
export function rewardsApplication(lang: Lang) {
  const p = t(lang).pricing;
  return {
    ...APP,
    name: REWARDS.name[lang],
    alternateName: REWARDS.name[otherLang(lang)],
    operatingSystem: "Web",
    url: absoluteUrl(pageHref(lang, "rewards")),
    installUrl: REWARDS_URL,
    inLanguage: lang,
    publisher: { "@id": ORG_ID },
    offers: REWARDS_TERMS.map((term) => ({
      "@type": "Offer",
      name: `${REWARDS.name[lang]} · ${p.terms[term]}`,
      price: REWARDS_PRICES[term],
      priceCurrency: "EGP",
      description: `${p.termTotal[term]}, ${p.rewards.perShop}`,
      url: absoluteUrl(pageHref(lang, "pricing", "rewards")),
    })),
  };
}

/** A FAQPage of the questions a page shows (kit/FaqList.astro), in the page's language. */
export function faqPage(lang: Lang, items: readonly { q: string; a: string }[]) {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}

/** The "Coming from Foodics?" steps (home/Foodics.astro) as a HowTo, each step linked to its place on the page. */
export function foodicsHowTo(lang: Lang) {
  const f = t(lang).foodics;
  const url = absoluteUrl(pageHref(lang, "home"));
  return {
    "@context": CONTEXT,
    "@type": "HowTo",
    "@id": `${url}#foodics`,
    name: f.howTo,
    description: f.lead,
    url: `${url}#foodics`,
    inLanguage: lang,
    step: f.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.t, text: s.b, url: `${url}#foodics-${i + 1}` })),
  };
}

/** Home → this page, in the page's language. */
export function breadcrumbs(lang: Lang, page: Exclude<PageKey, "home">) {
  const item = (position: number, key: PageKey) => ({ "@type": "ListItem", position, name: pageLabel(lang, key), item: absoluteUrl(pageHref(lang, key)) });
  return { "@context": CONTEXT, "@type": "BreadcrumbList", itemListElement: [item(1, "home"), item(2, page)] };
}
