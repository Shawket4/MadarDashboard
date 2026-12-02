/**
 * The offline archive's rules: which built files go in, which one width of an image it
 * keeps, and which file answers a request. The build (integrations/pack.mjs) and the service
 * worker (sw/sw.ts) both follow these, so what the build packs is what the worker finds.
 * Pure, no imports.
 *
 * In it: every page (not get.html, nginx's own fallback), every script, style, font (woff2:
 * every browser that runs a service worker reads it) and animation file, the icons, and each
 * image once. Not in it: the share images, the sitemaps, robots.txt, the Markdown copies.
 */

/** The widths an image keeps: the smallest at or above these (a tall image is a phone's). */
export const PHONE_SHOT = 720;
export const WIDE_SHOT = 1280;

/**
 * How an image's address names its group: Astro writes each width of one image as
 * "<name>.<hash>_<variant>.webp", and the group is "<name>.<hash>". A string, because the
 * worker's manifest carries it.
 */
export const SHOT_PATTERN = String.raw`^\/assets\/(.+?\.[\w-]{8})(?:_[\w-]+)?\.webp$`;
const SHOT = new RegExp(SHOT_PATTERN);

/** The group of an image address, or null when it is not one. */
export const shotGroup = (pathname: string): string | null => SHOT.exec(pathname)?.[1] ?? null;

export interface ShotSize {
  name: string;
  width: number;
  height: number;
}
/** The one width of an image the archive keeps. */
export function pickShot(sizes: readonly ShotSize[]): ShotSize {
  const sorted = [...sizes].sort((a, b) => a.width - b.width);
  const master = sorted[sorted.length - 1];
  if (!master) throw new Error("pack: an image with no sizes");
  const want = master.height > master.width ? PHONE_SHOT : WIDE_SHOT;
  return sorted.find((s) => s.width >= want) ?? master;
}

export type PackKind = "page" | "asset" | "image" | "icon";
/** What a built file is to the archive (its path under dist/), or null when it stays out. */
export function packKind(name: string, topFolders: readonly string[]): PackKind | null {
  if (/\.(br|gz)$/.test(name)) return null;
  if (name === "index.html" || name === "404.html") return "page";
  if (new RegExp(`^(${topFolders.join("|")})\\/(.+\\/)?index\\.html$`).test(name)) return "page";
  if (/^assets\/.+\.webp$/.test(name)) return "image";
  if (/^assets\/.+\.(js|css|json|wasm|woff2|svg|png|jpe?g)$/.test(name)) return "asset";
  if (/^(favicon[^/]*\.(ico|svg|png)|apple-touch-icon\.png|icon-\d+\.png|site\.webmanifest)$/.test(name)) return "icon";
  return null;
}

/** The address a packed file answers: a page by its folder, the rest by path. */
export const addressOf = (name: string): string => `/${name.endsWith("index.html") ? name.slice(0, -"index.html".length) : name}`;

/** The archive address that answers `pathname`, or null when the archive does not hold it. */
export function resolveInPack(pathname: string, files: ReadonlySet<string>, shots: Readonly<Record<string, string>>): string | null {
  if (files.has(pathname)) return pathname;
  if (pathname.endsWith("/index.html")) {
    const folder = pathname.slice(0, -"index.html".length);
    if (files.has(folder)) return folder;
  }
  // Any width of an image gets the one width the archive holds.
  const group = shotGroup(pathname);
  return (group && shots[group]) || null;
}

/** Every /assets/ address a page's HTML names (src, href and srcset), without ? or #, once each. */
export function namedAssets(html: string): string[] {
  const found = new Set<string>();
  for (const [, value = ""] of html.matchAll(/(?:src|href|srcset)="([^"]+)"/g)) {
    for (const part of value.split(",")) {
      const url = part.trim().split(/\s+/)[0] ?? "";
      if (url.startsWith("/assets/")) found.add(url.split(/[?#]/)[0]!);
    }
  }
  return [...found];
}

/** Width and height from a WebP file's header (lossy, lossless or extended). */
export function webpSize(buf: Uint8Array): [number, number] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const kind = String.fromCharCode(...buf.subarray(12, 16));
  const u24 = (at: number) => view.getUint8(at) | (view.getUint8(at + 1) << 8) | (view.getUint8(at + 2) << 16);
  if (kind === "VP8X") return [u24(24) + 1, u24(27) + 1];
  if (kind === "VP8 ") return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
  if (kind === "VP8L") {
    const bits = view.getUint32(21, true);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  throw new Error(`pack: not a WebP header (${JSON.stringify(kind)})`);
}

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json",
  wasm: "application/wasm",
  woff2: "font/woff2",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  webmanifest: "application/manifest+json",
};
/** The content type the worker answers a packed file with. */
export const contentType = (name: string): string => TYPES[name.slice(name.lastIndexOf(".") + 1)] ?? "application/octet-stream";

/** What the worker is handed (in front of sw.js): what the archive holds, and where it is. */
export interface PackManifest {
  /** The archive's content hash (the start of its SHA-256). */
  version: string;
  /** /assets/pack.<version>.tar */
  url: string;
  /** How many files it holds. */
  count: number;
  /** Every address it answers. */
  files: string[];
  /** An image group → the one address the archive holds for it. */
  shots: Record<string, string>;
}
