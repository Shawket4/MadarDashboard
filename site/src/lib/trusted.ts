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

/** Where a logo is drawn inside its file (px), and how much of that box is ink (0 to 1). */
export interface InkBox { x: number; y: number; width: number; height: number; coverage: number }

/** Below this alpha (of 255) a pixel is a soft edge or a speck, not the logo's box. */
const INK_ALPHA = 24;

/**
 * Measure a logo from its RGBA pixels: the box that holds what is drawn (files often carry
 * padding), and how solid the drawing is inside it. Null: nothing is drawn. Pure.
 */
export function inkBox(rgba: ArrayLike<number>, width: number, height: number): InkBox | null {
  let x0 = width, x1 = -1, y0 = height, y1 = -1, ink = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = rgba[(y * width + x) * 4 + 3] ?? 0;
      if (a <= INK_ALPHA) continue;
      ink += a / 255;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  return { x: x0, y: y0, width: w, height: h, coverage: Math.round((ink / (w * h)) * 1e6) / 1e6 };
}

/** How a logo is set in the band: the box its drawing fills, and where the whole file sits in that box. */
export interface OpticalFit { width: number; height: number; image: { width: number; height: number; left: number; top: number } }

/** The weight every mark is set to: a 1.5:1 mark, half ink, 30 px tall. */
const WEIGHT = 1.5 * 30 * 30 * Math.sqrt(0.5);
const MIN_HEIGHT = 16, MAX_HEIGHT = 36, MAX_WIDTH = 140;
const px = (n: number) => Math.round(n * 100) / 100;

/**
 * Size logos of different shapes and weights so they look one size side by side. Same
 * height does not: a wide solid wordmark towers over a square outline. So each is given
 * the same visual weight instead: the area of what is drawn, times the square root of how
 * solid it is. Sized by the drawing, not the file: padding is cut away by placing the whole
 * image larger than the box and shifting it. The logo's own shape is never bent. Pure.
 */
export function opticalFit(file: { width: number; height: number }, ink: InkBox | null): OpticalFit {
  const box = ink ?? { x: 0, y: 0, width: file.width, height: file.height, coverage: 0.5 };
  const ratio = box.width / box.height;
  let height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.sqrt(WEIGHT / (ratio * Math.sqrt(Math.max(box.coverage, 0.05))))));
  let width = height * ratio;
  if (width > MAX_WIDTH) { width = MAX_WIDTH; height = width / ratio; }
  const scale = height / box.height;
  return {
    width: px(width),
    height: px(height),
    image: { width: px(file.width * scale), height: px(file.height * scale), left: px(-box.x * scale) + 0, top: px(-box.y * scale) + 0 },
  };
}
