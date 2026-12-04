import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ImageIcon, Images, RotateCcw, Upload } from "lucide-react";

import { useAssetJob } from "@/components/app/asset-image";
import { SearchInput } from "@/components/app/search-input";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import {
  clearCategoryImage,
  setCategoryImage,
  uploadCategoryImage,
  useListCategories,
  useListCategoryImages,
} from "@/data/api/generated/api";
import type { Category, CategoryImageKind } from "@/data/api/generated/models";
import { cn } from "@/lib/utils";
import { CategoryArt, CategoryPicture, categoryPictureKind } from "./category-picture";
import { invalidateCatalog } from "./util";

/** What the uploader accepts, as the item picture does. */
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Letters as people type them when they search: case, and the Arabic forms
 * that are one letter to a reader (alef with or without hamza, taa marbuta
 * and haa, alef maqsura and yaa), diacritics and tatweel dropped.
 */
export function foldForSearch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

const kindName = (kind: CategoryImageKind, lang: string): string => {
  const names = kind.name_translations as Record<string, unknown> | null | undefined;
  const own = names?.[lang.split("-")[0]];
  return typeof own === "string" && own ? own : kind.name;
};

/**
 * The picture section of the category editor.
 *
 * Every category shows one picture on the till's category boxes, and the
 * server decides which (`resolved_image`): the owner's pick from the built-in
 * library, the owner's own upload, a match of the category's name against
 * the library, a picture borrowed from one of its items, or none. This shows
 * that picture and says which of those it is, and gives the owner the three
 * things they can do: pick from the library, upload their own, or go back to
 * automatic.
 */
export function CategoryImageField({ orgId, category }: { orgId: string; category: Category }) {
  const { t, i18n } = useTranslation();
  // The row this dialog was opened with is a snapshot: the list is what a
  // pick, an upload or a clear refreshes.
  const list = useListCategories({ org_id: orgId }, { query: { enabled: !!orgId } });
  const live = list.data?.find((c) => c.id === category.id) ?? category;
  const image = live.resolved_image;
  const shown = categoryPictureKind(image);

  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState<"pick" | "upload" | "clear" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const job = useAssetJob(jobId);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const status = job.data?.status;
    if (!jobId || (status !== "done" && status !== "failed")) return;
    if (status === "failed") setError(job.data?.error ?? t("uploader.processingFailed", "The image could not be processed"));
    setJobId(null);
    void invalidateCatalog();
  }, [jobId, job.data, t]);

  const processing = !!jobId;
  const chosen = image?.source === "override_catalog" || image?.source === "override_upload";
  const reason = processing
    ? t("menu.categoryImage.processing", "Your picture is being prepared…")
    : shown === "none"
      ? t("menu.categoryImage.none", "No picture yet")
      : chosen
        ? t("menu.categoryImage.chosen", "Chosen by you")
        : image?.source === "item"
          ? t("menu.categoryImage.fromItem", "From an item in this category")
          : image?.matched_by === "items"
            ? t("menu.categoryImage.matchedItems", "Picked automatically from the items in it")
            : t("menu.categoryImage.matchedName", "Picked automatically from the name");

  const pick = async (kind: CategoryImageKind) => {
    setBusy("pick");
    setError(null);
    try {
      await setCategoryImage(category.id, { catalog_key: kind.key });
      await invalidateCatalog();
      setPicking(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const upload = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError(t("uploader.notAnImage", "That's not an image file"));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t("uploader.tooLarge", { mb: Math.round(MAX_BYTES / (1024 * 1024)), defaultValue: "Image is too large" }));
      return;
    }
    setBusy("upload");
    try {
      const out = await uploadCategoryImage(category.id, { image: file });
      setPicking(false);
      if (out.status === "processing" && out.asset_job_id) setJobId(out.asset_job_id);
      await invalidateCatalog();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const clear = async () => {
    setBusy("clear");
    setError(null);
    try {
      await clearCategoryImage(category.id);
      await invalidateCatalog();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{t("menu.categoryImage.title", "Picture")}</p>
      <div className="flex items-center gap-3">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border bg-secondary text-muted-foreground">
          {processing ? (
            <Spinner className="size-5" />
          ) : (
            <CategoryPicture image={image} className="size-full" artClassName="size-10" fallback={<ImageIcon className="size-5" aria-hidden />} />
          )}
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm" role="status">
            {reason}
          </p>
          <p className="text-xs text-muted-foreground">{t("menu.categoryImage.hint", "Shown on the till's category boxes.")}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" aria-expanded={picking} onClick={() => setPicking((p) => !p)}>
          <Images /> {t("menu.categoryImage.choose", "Choose from the library")}
        </Button>
        <Button type="button" size="sm" variant="outline" loading={busy === "upload"} disabled={processing} onClick={() => fileRef.current?.click()}>
          <Upload /> {t("menu.categoryImage.upload", "Upload your own")}
        </Button>
        {chosen ? (
          <Button type="button" size="sm" variant="ghost" loading={busy === "clear"} onClick={() => void clear()}>
            <RotateCcw /> {t("menu.categoryImage.automatic", "Back to automatic")}
          </Button>
        ) : null}
      </div>
      <input
        ref={fileRef}
        data-testid="category-picture-file"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      {picking ? (
        <CategoryImageLibrary
          lang={i18n.language}
          selectedKey={image?.source === "override_catalog" || image?.source === "matched" ? (image.catalog_key ?? null) : null}
          busy={busy === "pick"}
          onPick={(kind) => void pick(kind)}
        />
      ) : null}
    </div>
  );
}

/** The built-in library: a search box over a grid of every kind. */
export function CategoryImageLibrary({
  lang,
  selectedKey,
  busy,
  onPick,
}: {
  lang: string;
  selectedKey: string | null;
  busy: boolean;
  onPick: (kind: CategoryImageKind) => void;
}) {
  const { t } = useTranslation();
  const catalog = useListCategoryImages();
  const [query, setQuery] = useState("");
  const kinds = useMemo(() => {
    const all = catalog.data?.kinds ?? [];
    const q = foldForSearch(query);
    if (!q) return all;
    return all.filter((k) => {
      const names = Object.values((k.name_translations ?? {}) as Record<string, unknown>).filter((n): n is string => typeof n === "string");
      return [k.name, k.key.replaceAll("_", " "), ...names].some((n) => foldForSearch(n).includes(q));
    });
  }, [catalog.data, query]);

  return (
    <div className="space-y-2 rounded-lg border bg-card p-2">
      <SearchInput value={query} onChange={setQuery} placeholder={t("menu.categoryImage.search", "Search pictures")} />
      {catalog.isLoading ? (
        <div className="grid h-24 place-items-center">
          <Spinner className="size-5" />
        </div>
      ) : kinds.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("menu.categoryImage.noResults", "No picture matches")}</p>
      ) : (
        <ul
          role="listbox"
          aria-label={t("menu.categoryImage.library", "Picture library")}
          aria-busy={busy}
          className="grid max-h-64 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-4"
        >
          {kinds.map((k) => {
            const selected = k.key === selectedKey;
            const name = kindName(k, lang);
            return (
              <li key={k.key} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  aria-label={name}
                  disabled={busy}
                  onClick={() => onPick(k)}
                  className={cn(
                    "relative flex w-full flex-col items-center gap-1 rounded-md border p-2 text-center text-foreground transition-colors",
                    "hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
                    selected ? "border-primary bg-accent" : "border-transparent",
                  )}
                >
                  {selected ? <Check className="absolute end-1 top-1 size-3.5" aria-hidden /> : null}
                  <CategoryArt url={k.image_url} className="size-9" />
                  <span className="line-clamp-2 text-xs leading-tight">{name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
