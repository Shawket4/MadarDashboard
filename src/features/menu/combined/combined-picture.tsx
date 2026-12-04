import type { Category, CategoryImageKind } from "@/data/api/generated/models";
import { cn } from "@/lib/utils";
import { CategoryArt, CategoryPicture } from "../category-picture";
import type { TillPicture } from "./rule";

/** The first letter of a name, as the till's monogram box writes it. */
const monogram = (name: string): string => Array.from(name.trim())[0]?.toUpperCase() ?? "";

/**
 * The picture a till draws on a combined category's box, as the rule resolved
 * it (`picture`): the catalogue's art for the manager's pick or a match of
 * the name, a member category's own picture, else the name's first letter.
 * One a till does not show has no resolved picture: the manager's pick
 * (`pickedKey`) still shows, else the letter.
 */
export function CombinedPicture({
  picture,
  pickedKey,
  name,
  kinds,
  categories,
  className,
  artClassName = "size-6",
}: {
  picture: TillPicture | undefined;
  pickedKey?: string | null;
  name: string;
  /** The catalogue of pictures (`GET /category-images`). */
  kinds: readonly CategoryImageKind[];
  categories: readonly Category[];
  /** The square it fills. */
  className?: string;
  artClassName?: string;
}) {
  const letter = (
    <span aria-hidden data-testid="combined-picture-monogram" className="text-sm font-semibold">
      {monogram(name)}
    </span>
  );
  const key = picture ? picture.catalog_key : pickedKey;
  const art = key ? kinds.find((k) => k.key === key) : undefined;
  const lender = picture?.category_id ? categories.find((c) => c.id === picture.category_id) : undefined;

  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary text-muted-foreground", className)}>
      {art ? (
        <span className="grid size-full place-items-center text-foreground">
          <CategoryArt url={art.image_url} className={artClassName} />
        </span>
      ) : lender ? (
        <CategoryPicture image={lender.resolved_image} className="size-full" artClassName={artClassName} fallback={letter} />
      ) : (
        letter
      )}
    </span>
  );
}
