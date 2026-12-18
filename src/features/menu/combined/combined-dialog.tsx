import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Images, Plus, RotateCcw, X } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import { useCreateCombinedCategory, useUpdateCombinedCategory } from "@/data/api/generated/api";
import type { Category, CategoryImageKind, CombinedCategory, MenuItem } from "@/data/api/generated/models";
import { getTranslatedName } from "@/lib/translation";
import { CategoryImageLibrary } from "../category-image-field";
import { arOf } from "../util";
import { CombinedPicture } from "./combined-picture";
import { invalidateCombined } from "./queries";
import { inTillOrder, tillCombined } from "./rule";
import { SortableList, SortableRow } from "./sortable";
import { OverflowText } from "@/components/ui/overflow-text";

/** The server's own limit (`COMBINED_CATEGORY_NAME`). */
const NAME_MAX = 80;
/** The id the preview gives a combined category that is not saved yet. */
const DRAFT_ID = "draft";

interface Props {
  orgId: string;
  /** Where a new one is made: none for the organisation, a branch for that branch's own. */
  branchId: string | null;
  /** The one being edited; none to add one. */
  combined: CombinedCategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The organisation's categories, items and the catalogue of pictures, as the page holds them. */
  categories: readonly Category[];
  items: readonly MenuItem[];
  kinds: readonly CategoryImageKind[];
}

/**
 * Add or edit a combined category: its name, the categories in it in the
 * order the till lays them out, and its picture. Under the fields, what the
 * till will open for it, from the same rule the till runs
 * (`rules.combined_shown` over the form as it stands).
 */
export function CombinedDialog({ orgId, branchId, combined, open, onOpenChange, categories, items, kinds }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const editing = !!combined;

  const schema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(1, t("common.requiredField", "This field is required"))
          .max(NAME_MAX, t("menu.combined.nameTooLong", { max: NAME_MAX, defaultValue: "Use {{max}} characters or fewer" })),
        name_ar: z
          .string()
          .trim()
          .max(NAME_MAX, t("menu.combined.nameTooLong", { max: NAME_MAX, defaultValue: "Use {{max}} characters or fewer" })),
        category_ids: z.array(z.string()).min(1, t("menu.combined.needsCategory", "Pick at least one category")),
        image_catalog_key: z.string().nullable(),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", name_ar: "", category_ids: [], image_catalog_key: null },
  });
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPicking(false);
    form.reset({
      name: combined?.name ?? "",
      name_ar: arOf(combined?.name_translations),
      category_ids: combined?.category_ids ?? [],
      image_catalog_key: combined?.image_catalog_key ?? null,
    });
  }, [open, combined, form]);

  const onDone = () => {
    toast.success(t("common.savedChanges", "Changes saved"));
    void invalidateCombined();
    onOpenChange(false);
  };
  const onErr = (e: unknown) => toast.error(getErrorMessage(e));
  const create = useCreateCombinedCategory({ mutation: { onSuccess: onDone, onError: onErr } });
  const update = useUpdateCombinedCategory({ mutation: { onSuccess: onDone, onError: onErr } });
  const busy = create.isPending || update.isPending;

  const submit = (v: Values) => {
    if (combined) {
      update.mutate({
        id: combined.id,
        data: {
          name: v.name,
          // The whole object replaces what is stored, so an emptied Arabic name is cleared.
          name_translations: v.name_ar ? { ar: v.name_ar } : {},
          category_ids: v.category_ids,
          image_catalog_key: v.image_catalog_key,
        },
      });
    } else {
      create.mutate({
        data: {
          org_id: orgId,
          ...(branchId ? { branch_id: branchId } : {}),
          name: v.name,
          name_translations: v.name_ar ? { ar: v.name_ar } : undefined,
          category_ids: v.category_ids,
          image_catalog_key: v.image_catalog_key,
        },
      });
    }
  };

  const name = useWatch({ control: form.control, name: "name" });
  const nameAr = useWatch({ control: form.control, name: "name_ar" });
  const memberIds = useWatch({ control: form.control, name: "category_ids" });
  const pictureKey = useWatch({ control: form.control, name: "image_catalog_key" });

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  // The categories still to add, in the order the POS lists them.
  const addable = useMemo(() => inTillOrder(categories, lang).filter((c) => !memberIds.includes(c.id)), [categories, lang, memberIds]);

  // What the till opens for the form as it stands (the rule's answer; none: nothing to sell).
  const preview = useMemo(
    () =>
      tillCombined(
        [{ id: combined?.id ?? DRAFT_ID, name: name.trim(), name_translations: nameAr.trim() ? { ar: nameAr.trim() } : {}, category_ids: memberIds, image_catalog_key: pictureKey }],
        null,
        categories,
        items,
        lang,
      ).at(0),
    [combined?.id, name, nameAr, memberIds, pictureKey, categories, items, lang],
  );
  const sectionOf = useMemo(() => new Map((preview?.sections ?? []).map((s) => [s.category_id, s])), [preview]);

  // Read while rendering, so the form tells this component when it changes: after a
  // refused save, each change to the members is checked again and the complaint goes.
  const { isSubmitted } = form.formState;
  const setMembers = (next: string[]) => form.setValue("category_ids", next, { shouldDirty: true, shouldValidate: isSubmitted });
  const setPicture = (key: string | null) => form.setValue("image_catalog_key", key, { shouldDirty: true });
  const itemCount = (sold: number) => t("menu.combined.itemCount", { count: sold, defaultValue: "{{count}} items" });
  const shownName = preview?.name ?? getTranslatedName({ name: name.trim(), name_translations: nameAr.trim() ? { ar: nameAr.trim() } : {} }, lang);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl" data-testid="combined-dialog">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("menu.combined.editTitle", "Edit combined category") : t("menu.combined.newTitle", "New combined category")}
          </DialogTitle>
          <DialogDescription>
            {branchId && !editing
              ? t("menu.combined.dialogDescBranch", "One box on this branch's tills that opens several categories at once. Other branches do not get it.")
              : t("menu.combined.dialogDesc", "One box on the till that opens several categories at once. The categories themselves stay as they are.")}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("common.name", "Name")}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ""} maxLength={NAME_MAX} autoComplete="off" data-testid="combined-field-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name_ar"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("bilingualField.arabicLabel", { label: t("common.name", "Name"), defaultValue: "{{label}} (ع)" })}</FormLabel>
                    <FormControl>
                      <Input dir="rtl" {...field} value={field.value ?? ""} maxLength={NAME_MAX} autoComplete="off" data-testid="combined-field-name-ar" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="category_ids"
              render={() => (
                <FormItem>
                  <FormLabel>{t("menu.combined.members", "Categories in it")}</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    {t("menu.combined.membersHint", "The till lays them out in this order, each under its own heading.")}
                  </p>
                  {memberIds.length > 0 ? (
                    <SortableList
                      ids={memberIds}
                      onMove={(from, to) => setMembers(arrayMove(memberIds, from, to))}
                      className="space-y-1.5"
                      data-testid="combined-field-members"
                    >
                      {memberIds.map((id, idx) => {
                        const category = byId.get(id);
                        const label = category ? getTranslatedName(category, lang) : t("menu.combined.unknownCategory", "A category that is gone");
                        const section = sectionOf.get(id);
                        return (
                          <SortableRow
                            key={id}
                            id={id}
                            name={label}
                            index={idx}
                            count={memberIds.length}
                            canMove
                            onMoveUp={() => setMembers(arrayMove(memberIds, idx, idx - 1))}
                            onMoveDown={() => setMembers(arrayMove(memberIds, idx, idx + 1))}
                            testId={`combined-member-${id}`}
                            moveTestId="combined-member-move"
                            className="gap-2 p-1.5"
                            actions={
                              <Button
                                type="button" variant="ghost" size="icon" className="size-8"
                                data-testid={`combined-member-remove-${id}`}
                                onClick={() => setMembers(memberIds.filter((m) => m !== id))}
                                aria-label={t("menu.combined.removeNamed", { name: label, defaultValue: "Remove {{name}}" })}
                              >
                                <X className="size-4" />
                              </Button>
                            }
                          >
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-x-2">
                                <OverflowText className="text-sm font-medium">{label}</OverflowText>
                                {category && !category.is_active ? (
                                  <Badge variant="outline" className="font-normal">
                                    {t("common.inactive", "Inactive")}
                                  </Badge>
                                ) : null}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {section ? itemCount(section.item_ids.length) : t("menu.combined.memberNothing", "Nothing on sale: the till leaves it out")}
                              </span>
                            </span>
                          </SortableRow>
                        );
                      })}
                    </SortableList>
                  ) : null}
                  {addable.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">{t("menu.combined.addCategories", "Add a category")}</p>
                      <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto" data-testid="combined-field-addable">
                        {addable.map((c) => {
                          const label = getTranslatedName(c, lang);
                          return (
                            <li key={c.id}>
                              <Button
                                type="button" variant="outline" size="sm" className="h-8 font-normal"
                                data-testid={`combined-member-add-${c.id}`}
                                onClick={() => setMembers([...memberIds, c.id])}
                                aria-label={t("menu.combined.addNamed", { name: label, defaultValue: "Add {{name}}" })}
                              >
                                <Plus className="size-3.5" aria-hidden />
                                {c.is_active ? label : t("menu.combined.memberOff", { name: label, defaultValue: "{{name}} (off)" })}
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : categories.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("menu.combined.noCategories", "This menu has no categories yet. Add categories under Items first.")}</p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <p className="text-sm font-medium">{t("menu.categoryImage.title", "Picture")}</p>
              <div className="flex items-center gap-3">
                <CombinedPicture
                  picture={preview?.picture}
                  pickedKey={pictureKey}
                  name={shownName}
                  kinds={kinds}
                  categories={categories}
                  className="size-16 rounded-xl border"
                  artClassName="size-10"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm" role="status" data-testid="combined-picture-state">
                    {pictureKey ? t("menu.categoryImage.chosen", "Chosen by you") : t("menu.combined.pictureAutomatic", "Automatic")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("menu.combined.pictureHint", "Automatic picks a picture from the name, else borrows one from a category in it.")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" aria-expanded={picking} data-testid="combined-picture-choose" onClick={() => setPicking((p) => !p)}>
                  <Images /> {t("menu.categoryImage.choose", "Choose from the library")}
                </Button>
                {pictureKey ? (
                  <Button type="button" size="sm" variant="ghost" data-testid="combined-picture-automatic" onClick={() => setPicture(null)}>
                    <RotateCcw /> {t("menu.categoryImage.automatic", "Back to automatic")}
                  </Button>
                ) : null}
              </div>
              {picking ? (
                <CategoryImageLibrary
                  lang={lang}
                  selectedKey={pictureKey}
                  busy={false}
                  onPick={(kind) => {
                    setPicture(kind.key);
                    setPicking(false);
                  }}
                />
              ) : null}
            </div>

            <section className="space-y-2 rounded-lg border bg-secondary/40 p-3" aria-label={t("menu.combined.previewTitle", "What the till opens")} data-testid="combined-preview">
              <p className="text-xs font-medium text-muted-foreground">{t("menu.combined.previewTitle", "What the till opens")}</p>
              {preview ? (
                <>
                  <p className="text-sm font-semibold" data-testid="combined-preview-name">
                    {preview.name}
                  </p>
                  <ol className="space-y-1">
                    {preview.sections.map((s) => (
                      <li key={s.category_id} className="flex items-baseline justify-between gap-3 text-sm" data-testid={`combined-preview-section-${s.category_id}`}>
                        <OverflowText className="min-w-0">{s.name}</OverflowText>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{itemCount(s.item_ids.length)}</span>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="combined-preview-empty">
                  {memberIds.length === 0
                    ? t("menu.combined.previewPick", "Add a category to see what the till will open.")
                    : t("menu.combined.previewNothing", "The till will not show this yet: none of its categories has an item on sale.")}
                </p>
              )}
            </section>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t("common.cancel", "Cancel")}
              </Button>
              <Button type="submit" loading={busy} data-testid="combined-save">
                {t("common.save", "Save")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
