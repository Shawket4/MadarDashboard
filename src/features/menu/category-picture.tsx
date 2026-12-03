import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";

import type { CategoryImage } from "@/data/api/generated/models";
import { cn } from "@/lib/utils";

/** The sources this build draws. Any other (a newer server's) is no picture. */
const CATALOG_SOURCES = new Set(["override_catalog", "matched"]);
const PHOTO_SOURCES = new Set(["override_upload", "item"]);

export type CategoryPictureKind = "art" | "photo" | "none";

/** What `resolved_image` gives this build to draw. */
export function categoryPictureKind(image: CategoryImage | null | undefined): CategoryPictureKind {
  if (!image?.url) return "none";
  if (CATALOG_SOURCES.has(image.source) && image.catalog_key) return "art";
  if (PHOTO_SOURCES.has(image.source)) return "photo";
  return "none";
}

/**
 * A picture of the built-in catalogue, tinted with the text colour.
 *
 * The catalogue's art is one ink and its opacity (a line and a 14% wash), so
 * it is painted through a mask: the element's own colour shows wherever the
 * picture has ink. That is what makes it the theme's ink in light and in
 * dark, which an `<img>` of a black drawing cannot be.
 */
export function CategoryArt({ url, className }: { url: string; className?: string }) {
  const mask = `url("${url}")`;
  const style: CSSProperties = {
    maskImage: mask,
    WebkitMaskImage: mask,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
    maskSize: "contain",
    WebkitMaskSize: "contain",
  };
  return <span aria-hidden data-testid="category-picture-art" className={cn("block bg-current", className)} style={style} />;
}

/**
 * The picture a category resolves to (`resolved_image`): the catalogue's art
 * for a library pick or an automatic match, the photo for the shop's own
 * upload or an item's picture, else `fallback`. A photo that fails to load is
 * the fallback too.
 */
export function CategoryPicture({
  image,
  className,
  artClassName = "size-3/4",
  fallback = null,
}: {
  image: CategoryImage | null | undefined;
  /** The square it fills. */
  className?: string;
  /** The art's own size inside the square (a line drawing wants air). */
  artClassName?: string;
  fallback?: ReactNode;
}) {
  const kind = categoryPictureKind(image);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = image?.url ?? "";
  if (kind === "art") {
    return (
      <span className={cn("grid place-items-center text-foreground", className)}>
        <CategoryArt url={url} className={artClassName} />
      </span>
    );
  }
  if (kind === "photo" && failedUrl !== url) {
    return (
      <img
        data-testid="category-picture-photo"
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailedUrl(url)}
        className={cn("object-cover", className)}
      />
    );
  }
  return <>{fallback}</>;
}
