// The Meta Pixel's PageView, on the live site only (never localhost or a preview). Off until
// the build has PUBLIC_META_PIXEL_ID (CI: the META_PIXEL_ID variable). Meta's file is loaded
// by shared/meta-pixel.ts (never the inline snippet, which the CSP refuses).
import { metaPixel } from "@shared/meta-pixel";

export function initMetaPixel(host: string = location.hostname): void {
  const id = (import.meta.env.PUBLIC_META_PIXEL_ID as string | undefined)?.trim();
  if (id && host === "get.madar-pos.cloud") metaPixel(id)("track", "PageView");
}
