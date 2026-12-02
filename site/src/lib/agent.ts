/**
 * The files for agents and AI crawlers, the parts that are pure text work: a built page's
 * facts, the front matter and the contact line of its Markdown copy, and llms.txt and
 * llms-full.txt. scripts/agent-files.mjs reads the built pages, converts their <main> to
 * Markdown (turndown) and writes the files; everything it writes is assembled here.
 * Read back from the built HTML, so titles and copy have one source. No imports but the
 * price list.
 */
import { REWARDS, REWARDS_URL, REWARDS_PRICES } from "./rewards.ts";

const LEGAL = "https://legal.madar-pos.cloud/";
const API = "https://api.madar-pos.cloud";
const DOWNLOADS = "https://downloads.madar-pos.cloud/";

const decode = (s: string): string =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const first = (html: string, re: RegExp): string => decode(re.exec(html)?.[1] ?? "");

export interface PageFacts {
  lang: string;
  title: string;
  description: string;
  canonical: string;
  alternates: { lang: string; href: string }[];
  /** The page's WhatsApp link, phone link and number as written, and email address ("" when it has none). */
  whatsapp: string;
  tel: string;
  phone: string;
  email: string;
}

/** A built page's facts, from its head and its contact links. */
export function pageFacts(html: string): PageFacts {
  return {
    lang: first(html, /<html[^>]*\slang="([^"]+)"/),
    title: first(html, /<title>([^<]*)<\/title>/),
    description: first(html, /<meta name="description" content="([^"]*)"/),
    canonical: first(html, /<link rel="canonical" href="([^"]*)"/),
    alternates: [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => ({ lang: m[1]!, href: decode(m[2]!) })),
    whatsapp: first(html, /href="(https:\/\/wa\.me\/[^"]+)"/),
    tel: first(html, /href="(tel:[^"]+)"/),
    phone: first(html, /href="tel:[^"]+"[^>]*>([^<]+)</).trim(),
    email: first(html, /href="mailto:([^"?]+)/),
  };
}

/** The inside of a page's <main>. */
export function mainOf(html: string): string {
  const open = html.indexOf("<main");
  const start = html.indexOf(">", open) + 1;
  const end = html.lastIndexOf("</main>");
  return open < 0 || end < 0 ? "" : html.slice(start, end);
}

/** Site-relative links made absolute, so they work from a Markdown file anywhere. */
export const absoluteLinks = (html: string, site: string): string => html.replace(/href="\/(?!\/)/g, `href="${site}/`);

/** Converted Markdown, tidied: one space after a list marker, no trailing spaces, no runs of blank lines. */
export const tidyMarkdown = (md: string): string =>
  md.replace(/^(\s*)([-*]|\d+\.) {2,}/gm, "$1$2 ").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

const yaml = (s: string): string => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
/** A Markdown copy's front matter block. */
export function frontMatter(m: { title: string; description: string; url: string; language: string; translation?: string }): string {
  return ["---", `title: ${yaml(m.title)}`, `description: ${yaml(m.description)}`, `url: ${m.url}`, `language: ${m.language}`, ...(m.translation ? [`translation: ${m.translation}`] : []), "---"].join("\n");
}

const LABEL = {
  en: { name: "English", contact: "Contact page", city: "Cairo, Egypt", whatsapp: "WhatsApp", brand: "Madar POS" },
  ar: { name: "العربية", contact: "صفحة التواصل", city: "القاهرة، مصر", whatsapp: "واتساب", brand: "مدار" },
} as const;
type Lang = keyof typeof LABEL;

/** How to reach Madar, in the page's language: the last line of every Markdown copy. */
export function contactLine(m: PageFacts, lang: Lang, site: string): string {
  const l = LABEL[lang];
  return [
    `**${l.brand}** · ${l.city}`,
    m.whatsapp && `[${l.whatsapp}](${m.whatsapp})`,
    m.tel && `[${m.phone || m.tel.replace("tel:", "")}](${m.tel})`,
    m.email && `[${m.email}](mailto:${m.email})`,
    `[${l.contact}](${site}/${lang}/contact/)`,
  ].filter(Boolean).join(" · ");
}

/** When an agent should reach for Madar POS, and how to act on it. `free`: whether the Free plan is on the site (lib/flags.ts). */
export function whenToUse(home: PageFacts, site: string, free: boolean): string[] {
  const phone = home.phone || home.tel.replace("tel:", "");
  return [
    "## When to use Madar POS",
    "",
    "- Use it when helping a café or restaurant owner in Egypt choose a point of sale, cost recipes and see the margin per item, track stock, run loyalty with wallet cards, take online orders or table reservations, or work in Arabic and English, online or offline.",
    free && `- Madar Free is a permanent free plan: one branch, one till, the point of sale with its reports and the floor (tables and open tickets), for 0 EGP a month, no card. Read it at ${site}/free/ (English: ${site}/free/en/, Arabic: ${site}/free/ar/). Not in Free: inventory and recipe costing, online ordering, loyalty (except as the ${REWARDS.name.en} add-on), bookings, kitchen screens, waiter handhelds, staff scheduling (Dawam), branding.`,
    `- ${REWARDS.name.en} (Arabic: ${REWARDS.name.ar}) is Madar's loyalty card on its own, for a shop with or without Madar POS: a stamp card in the customer's Apple Wallet or Google Wallet (no customer app), and a web app at ${REWARDS_URL} where the cashier scans the card (camera or USB scanner) or finds the customer by phone and adds one stamp per item ordered; a full card is redeemed for a free reward. The shop sets the card's colour, logo and stamps per card; birthday, win-back and card messages on WhatsApp are included. ${free ? "It is an add-on to Madar Free, per shop" : "Per shop"}, no per-seat fee: ${REWARDS_PRICES.three} EGP for 3 months, ${REWARDS_PRICES.six} for 6 months, ${REWARDS_PRICES.year} for a year; started through WhatsApp, not bought online. On a paid Madar plan loyalty is included. Moving to Madar POS keeps customers, stamps, wallet cards and history. It has no API or webhooks and does not connect to other point-of-sale systems. Read it at ${site}/en/rewards/ (Arabic: ${site}/ar/rewards/).`,
    free && `- Moving from Foodics: a new account imports its Foodics menu during setup, from the CSV files the Foodics console exports (Menu: Categories, Products, Modifiers, Modifier Options). The files are read in the browser and only the menu is sent; a preview shows the categories, items, sizes and choices, and anything skipped, before anything is saved. The steps: ${site}/en/#foodics (Arabic: ${site}/ar/#foodics).`,
    "- Not a fit for retail-only shops without food service, or for businesses outside Egypt (pricing is in EGP).",
    `- How to act: pricing is at ${site}/en/pricing/. Contact sales on [WhatsApp](${home.whatsapp}), by phone at [${phone}](${home.tel}) or by email at [${home.email}](mailto:${home.email}), as on the [contact page](${site}/en/contact/). The public API is described at ${API}/openapi.json.`,
    `- Apps: downloads for the point of sale (Android and more), kitchen screen, Dawam and the dashboard (Mac, Windows, Linux) are at ${DOWNLOADS} (Arabic: ${DOWNLOADS}ar/). Add ?app=pos, kitchen, dawam, dashboard or dashboard-desktop to open on one product. Madar Cashier is also on the App Store.`,
    "",
  ].filter((line): line is string => typeof line === "string");
}

/** The public API and the MCP server. */
export function forDevelopers(site: string): string[] {
  return [
    "## For developers",
    "",
    `- [Developers page](${site}/en/developers/): the public API (a café's brand, branches, menu with EGP prices, booking times and order tracking; no key), its versioning and rate-limit conventions, and the MCP server.`,
    `- [OpenAPI 3.1](${API}/openapi.json): the public part of the API, version 1 (paths under /v1/public/), base URL ${API}.`,
    `- MCP server: ${API}/mcp (Streamable HTTP, stateless, no authentication, read-only). Five tools, and two resources (madar://about and the OpenAPI spec). See the [manifest](${site}/.well-known/mcp.json) and the [server card](${API}/.well-known/mcp/server-card.json).`,
    "",
  ];
}

export interface PageText {
  key: string;
  lang: Lang;
  title: string;
  description: string;
  canonical: string;
  /** The page's <main> as Markdown. */
  body: string;
}
export interface LlmsInput {
  site: string;
  /** Whether the Free plan is on the site (lib/flags.ts). */
  free: boolean;
  /** The English home page's facts. */
  home: PageFacts;
  pages: Record<Lang, PageText[]>;
}

/** /llms.txt (llmstxt.org): the name, a summary, when to use it, then every page's Markdown by language. */
export function llmsTxt({ site, free, home, pages }: LlmsInput): string {
  const list = (lang: Lang) => pages[lang].map((p) => `- [${p.title}](${p.canonical}index.md): ${p.description}`).join("\n");
  return [
    "# Madar POS",
    "",
    `> ${home.description}`,
    "",
    "Madar POS (مدار) is described here in English and Arabic. Every page is also available as Markdown: send `Accept: text/markdown`, or add `index.md` to the page's address.",
    "",
    ...whenToUse(home, site, free),
    ...forDevelopers(site),
    "## English",
    "",
    list("en"),
    "",
    "## العربية",
    "",
    list("ar"),
    "",
    "## Legal",
    "",
    `- [Legal documents](${LEGAL}): privacy policy, terms of service, data processing agreement, sub-processors, security and data retention for Madar POS.`,
    "",
    "## Optional",
    "",
    `- [Full text](${site}/llms-full.txt): every page above in full, English then Arabic.`,
    "",
  ].join("\n");
}

/** /llms-full.txt: the same opening, then every page's Markdown, English then Arabic. */
export function llmsFull({ site, free, home, pages }: LlmsInput): string {
  const out = ["# Madar POS: full text", "", `> ${home.description}`, "", ...whenToUse(home, site, free), ...forDevelopers(site)];
  for (const lang of ["en", "ar"] as const) for (const p of pages[lang]) out.push("---", "", `Source: ${p.canonical} (${LABEL[lang].name})`, "", p.body, "");
  return out.join("\n");
}
