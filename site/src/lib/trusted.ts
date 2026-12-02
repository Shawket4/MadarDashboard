/**
 * The shops in the home page's "Trusted by": reading a shop's public brand from the Madar
 * API's answer, and the rules for showing it. Pure: scripts/fetch-trusted.mjs does the
 * fetching and writes src/data/trusted.json and src/assets/trusted/; pages read those
 * (src/data/trusted.ts) and never the API.
 *
 * Nothing here invents anything: a shop with no logo keeps a null and is shown by its name
 * set in type, and a name or a colour the API did not give is an error.
 */
import { contrast } from "./contrast.ts";

/** The public API. Brand: MadarRust src/orgs/public.rs (`GET /public/orgs/brand`, also under /v1). */
export const API_ORIGIN = "https://api.madar-pos.cloud";
/** Shops live at <slug>.<this>. */
export const SHOP_DOMAIN = "madar-pos.cloud";

/** The site's two neutral grounds, as the tokens have them (styles/tokens.css). */
const PAPER = "#eff3f4";
const INK = "#14181e";

export interface TrustedBrand {
  slug: string;
  /** The shop's own name, as the API gives it (it has one language). */
  name: string;
  /** The shop's own public page. */
  href: string;
  /** Where its logo is, or null when it has none. */
  logoUrl: string | null;
  /** Its cover image, or null. */
  coverUrl: string | null;
  /** True when the logo is one colour on transparency (the API's `logo_is_mark`). */
  mark: boolean;
  /** The shop's palette, lower-case #rrggbb. */
  colors: { background: string; foreground: string; accent: string };
}

/** One DNS label: lower-case letters, digits and inner dashes, 1 to 63 long. */
export const isSlug = (s: string): boolean => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s);

/** A shop's own public page. */
export const shopHref = (slug: string): string => `https://${slug}.${SHOP_DOMAIN}/`;

/** The endpoint a shop's name, logo and colours come from. */
export const brandEndpoint = (slug: string): string => `${API_ORIGIN}/v1/public/orgs/brand?slug=${encodeURIComponent(slug)}`;

/** The shop's logo on its own ground, as the API draws it (a square PNG). */
export const tileEndpoint = (slug: string, size = 512): string =>
  `${API_ORIGIN}/v1/public/orgs/favicon?slug=${encodeURIComponent(slug)}&size=${size}`;

/** An asset address worth fetching: the API's own host, over https. */
export function isShopAsset(url: unknown): url is string {
  if (typeof url !== "string") return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.host === new URL(API_ORIGIN).host;
  } catch {
    return false;
  }
}

/** A shop's file name without its extension: "rue-logo", "rue-tile". */
export const fileStem = (slug: string, kind: "logo" | "tile" | "cover"): string => `${slug}-${kind}`;

const colour = (value: unknown, what: string): string => {
  if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${what}: not a #RRGGBB colour (${JSON.stringify(value)})`);
  return value.toLowerCase();
};

/**
 * A shop's brand from the API's answer to `brandEndpoint(slug)`. Throws when the answer is
 * not this shop's brand; an asset address that is not the API's own becomes null.
 */
export function parseBrand(slug: string, json: unknown): TrustedBrand {
  if (!json || typeof json !== "object") throw new Error(`${slug}: the answer is not a brand`);
  const b = json as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) throw new Error(`${slug}: the brand has no name`);
  if (b.slug !== slug) throw new Error(`${slug}: the answer is for slug ${JSON.stringify(b.slug)}`);
  return {
    slug,
    name,
    href: shopHref(slug),
    logoUrl: isShopAsset(b.logo_url) ? b.logo_url : null,
    coverUrl: isShopAsset(b.card_image_url) ? b.card_image_url : null,
    mark: b.logo_is_mark === true,
    colors: {
      background: colour(b.background_color, `${slug}: background colour`),
      foreground: colour(b.foreground_color, `${slug}: foreground colour`),
      accent: colour(b.accent_color, `${slug}: accent colour`),
    },
  };
}

/**
 * The neutral plate a mark of one colour sits on with its own colour untouched: Paper or
 * Ink, whichever it stands out from more.
 */
export const plateFor = (markColour: string): "paper" | "ink" => (contrast(markColour, PAPER) >= contrast(markColour, INK) ? "paper" : "ink");
