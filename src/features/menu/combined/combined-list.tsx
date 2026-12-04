import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Trash2 } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";

import { StatusPill } from "@/components/app/status-pill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import { useHideCombinedCategory, useReorderCombinedCategories, useShowCombinedCategory } from "@/data/api/generated/api";
import type { Category, CategoryImageKind, CombinedCategory } from "@/data/api/generated/models";
import { useFlip } from "@/lib/motion";
import { getTranslatedName } from "@/lib/translation";
import { CombinedPicture } from "./combined-picture";
import { invalidateCombined, setCombinedList } from "./queries";
import type { TillCombined } from "./rule";
import { SortableList, SortableRow } from "./sortable";

/** One combined category as the page lists it. */
export interface CombinedRow {
  combined: CombinedCategory;
  /** The branch the page is on hides it (the rule's flag). */
  hidden: boolean;
  /** What a till shows for it (the rule's answer); none: a till does not show it, it has nothing to sell. */
  till: TillCombined | undefined;
}

/** What every row draws from: the menu's categories and the catalogue of pictures. */
export interface RowContext {
  lang: string;
  categoriesById: ReadonlyMap<string, Category>;
  categories: readonly Category[];
  kinds: readonly CategoryImageKind[];
}

/** A combined category's name for the reader: the rule's where a till shows it. */
export const rowName = (row: CombinedRow, lang: string): string => row.till?.name ?? getTranslatedName(row.combined, lang);

/** "12 items in 3 categories": what the till opens, counted from the rule's sections. */
export function useTillLine() {
  const { t } = useTranslation();
  return (till: TillCombined): string => {
    const sold = till.sections.reduce((n, s) => n + s.item_ids.length, 0);
    const items = t("menu.combined.itemCount", { count: sold, defaultValue: "{{count}} items" });
    const categories = t("menu.combined.categoryCount", { count: till.sections.length, defaultValue: "{{count}} categories" });
    return t("menu.combined.tillLine", { items, categories, defaultValue: "On the till: {{items}} in {{categories}}" });
  };
}

/** The picture, the name, the member categories in order, and what the till makes of it. */
function RowBody({ row, ctx, showHiddenCount }: { row: CombinedRow; ctx: RowContext; showHiddenCount: boolean }) {
  const { t } = useTranslation();
  const tillLine = useTillLine();
  const { combined, till } = row;
  const name = rowName(row, ctx.lang);
  const hiddenAt = combined.hidden_branch_ids.length;

  return (
    <>
      <CombinedPicture
        picture={till?.picture}
        pickedKey={combined.image_catalog_key}
        name={name}
        kinds={ctx.kinds}
        categories={ctx.categories}
        className="size-10"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate text-sm font-medium" data-testid={`combined-name-${combined.id}`}>
            {name}
          </span>
          {till ? null : (
            <span data-testid={`combined-not-shown-${combined.id}`}>
              <StatusPill tone="warning" size="sm">
                {t("menu.combined.notShown", "Not shown on the till")}
              </StatusPill>
            </span>
          )}
          {showHiddenCount && hiddenAt > 0 ? (
            <Badge variant="outline" className="font-normal" data-testid={`combined-hidden-count-${combined.id}`}>
              {t("menu.combined.hiddenAt", { count: hiddenAt, defaultValue: "Hidden at {{count}} branches" })}
            </Badge>
          ) : null}
        </div>
        {combined.category_ids.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("menu.combined.members", "Categories in it")}>
            {combined.category_ids.map((id) => {
              const category = ctx.categoriesById.get(id);
              if (!category) return null;
              const label = getTranslatedName(category, ctx.lang);
              return (
                <li key={id}>
                  <Badge variant="secondary" className="font-normal">
                    {category.is_active ? label : t("menu.combined.memberOff", { name: label, defaultValue: "{{name}} (off)" })}
                  </Badge>
                </li>
              );
            })}
          </ul>
        ) : null}
        <p className="text-xs text-muted-foreground" data-testid={`combined-till-line-${combined.id}`}>
          {till
            ? tillLine(till)
            : combined.category_ids.length === 0
              ? t("menu.combined.notShownEmpty", "It has no categories yet.")
              : t("menu.combined.notShownNothing", "Its categories have nothing on sale.")}
        </p>
      </div>
    </>
  );
}

interface ReorderListProps {
  orgId: string;
  /** Whose list this is: none for the organisation's, a branch for that branch's own. */
  branchId: string | null;
  /** In the rule's order. */
  rows: CombinedRow[];
  ctx: RowContext;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (combined: CombinedCategory) => void;
  onDelete: (row: CombinedRow) => void;
  testId: string;
}

/**
 * The combined categories of one scope, in the order the till shows them.
 * Reordering is optimistic, as the category order is: the rows move at once,
 * `PUT /combined-categories/order` persists every id of the scope, and a
 * failed save puts the rows back and says why.
 */
export function CombinedReorderList({ orgId, branchId, rows, ctx, canEdit, canDelete, onEdit, onDelete, testId }: ReorderListProps) {
  const { t } = useTranslation();
  const serverIds = rows.map((r) => r.combined.id);
  const serverKey = serverIds.join(" ");
  // The order on screen: the rule's, or the one just dragged into while it saves.
  const [order, setOrder] = useState<string[]>(serverIds);
  const listRef = useRef<HTMLOListElement>(null);
  // Arrow moves, a rollback and a row added or removed slide; a drag already put them there.
  const [slides, setSlides] = useState(0);
  useFlip(listRef, `${slides}:${order.length}`);

  const reorder = useReorderCombinedCategories({
    mutation: {
      onError: (e) => {
        setOrder(serverIds);
        setSlides((n) => n + 1);
        toast.error(getErrorMessage(e));
      },
      onSuccess: (list) => {
        setCombinedList(orgId, list);
        toast.success(t("common.savedChanges", "Changes saved"));
        void invalidateCombined();
      },
    },
  });
  useEffect(() => {
    if (!reorder.isPending) setOrder(serverIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverKey]);

  const byId = new Map(rows.map((r) => [r.combined.id, r]));
  const shown = order.map((id) => byId.get(id)).filter((r): r is CombinedRow => !!r);
  const ids = shown.map((r) => r.combined.id);

  const commit = (next: string[]) => {
    setOrder(next);
    reorder.mutate({ data: { org_id: orgId, ...(branchId ? { branch_id: branchId } : {}), ordered_ids: next } });
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length) return;
    setSlides((n) => n + 1);
    commit(arrayMove(ids, from, to));
  };

  return (
    <SortableList ids={ids} onMove={(from, to) => commit(arrayMove(ids, from, to))} listRef={listRef} data-testid={testId} aria-busy={reorder.isPending}>
      {shown.map((row, idx) => {
        const name = rowName(row, ctx.lang);
        const id = row.combined.id;
        return (
          <SortableRow
            key={id}
            id={id}
            name={name}
            index={idx}
            count={shown.length}
            canMove={canEdit}
            onMoveUp={() => move(idx, idx - 1)}
            onMoveDown={() => move(idx, idx + 1)}
            testId={`combined-row-${id}`}
            moveTestId="combined-move"
            className="flex-wrap sm:flex-nowrap"
            actions={
              <>
                {canEdit ? (
                  <Button
                    type="button" variant="ghost" size="icon" className="size-8"
                    data-testid={`combined-edit-${id}`}
                    onClick={() => onEdit(row.combined)}
                    aria-label={t("menu.combined.editNamed", { name, defaultValue: "Edit {{name}}" })}
                  >
                    <Pencil className="size-4" />
                  </Button>
                ) : null}
                {canDelete ? (
                  <Button
                    type="button" variant="ghost" size="icon" className="size-8 text-destructive"
                    data-testid={`combined-delete-${id}`}
                    onClick={() => onDelete(row)}
                    aria-label={t("menu.combined.deleteNamed", { name, defaultValue: "Delete {{name}}" })}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </>
            }
          >
            <RowBody row={row} ctx={ctx} showHiddenCount={!branchId} />
          </SortableRow>
        );
      })}
    </SortableList>
  );
}

/**
 * The organisation's combined categories as one branch sees them: read where
 * they stand (they are edited under All branches), each with the one thing a
 * branch decides, whether its tills show it.
 */
export function OrganisationAtBranchList({
  branchId,
  rows,
  ctx,
  canEdit,
  testId,
}: {
  branchId: string;
  rows: CombinedRow[];
  ctx: RowContext;
  canEdit: boolean;
  testId: string;
}) {
  const { t } = useTranslation();
  // The switch shows where it is going while the request is out.
  const [going, setGoing] = useState<{ id: string; hidden: boolean } | null>(null);
  const mutation = {
    onError: (e: unknown) => {
      setGoing(null);
      toast.error(getErrorMessage(e));
    },
    onSuccess: async () => {
      toast.success(t("common.savedChanges", "Changes saved"));
      await invalidateCombined();
      setGoing(null);
    },
  };
  const hide = useHideCombinedCategory({ mutation });
  const show = useShowCombinedCategory({ mutation });
  const busy = hide.isPending || show.isPending || !!going;

  const setShown = (id: string, shown: boolean) => {
    setGoing({ id, hidden: !shown });
    (shown ? show : hide).mutate({ id, branchId });
  };

  return (
    <ul className="space-y-2" data-testid={testId}>
      {rows.map((row) => {
        const id = row.combined.id;
        const hidden = going?.id === id ? going.hidden : row.hidden;
        const name = rowName(row, ctx.lang);
        const switchId = `combined-show-${id}`;
        return (
          <li
            key={id}
            data-testid={`combined-row-${id}`}
            data-hidden={hidden}
            className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-2.5 sm:flex-nowrap"
          >
            <RowBody row={row} ctx={ctx} showHiddenCount={false} />
            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor={switchId} className="text-xs text-muted-foreground">
                {t("menu.combined.showHere", "Show on this branch's tills")}
              </label>
              <Switch
                id={switchId}
                data-testid={`combined-show-switch-${id}`}
                checked={!hidden}
                disabled={!canEdit || busy}
                onCheckedChange={(on) => setShown(id, on)}
                aria-label={t("menu.combined.showHereNamed", { name, defaultValue: "Show {{name}} on this branch's tills" })}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
