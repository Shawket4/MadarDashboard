import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Combine, Plus, Store } from "lucide-react";

import { useConfirm } from "@/components/app/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Page, PageHeader } from "@/components/app/page";
import { SectionHeader } from "@/components/app/section-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import {
  deleteCombinedCategory,
  useListBranches,
  useListCategories,
  useListCategoryImages,
  useListCombinedCategories,
  useListMenuItems,
} from "@/data/api/generated/api";
import type { CombinedCategory } from "@/data/api/generated/models";
import { useAuthz, useAuthzAt } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { CombinedDialog } from "./combined-dialog";
import { CombinedReorderList, OrganisationAtBranchList, rowName, type CombinedRow, type RowContext } from "./combined-list";
import { combinedListParams, invalidateCombined } from "./queries";
import { branchListedCombined, listedCombined, tillCombined, type ListedCombined, type TillCombined } from "./rule";

const NONE: never[] = [];

/**
 * Menu › Combined categories: the POS's selling shortcuts. A combined
 * category is one extra box on the till's category row that opens several
 * real categories at once; nothing else (the menu, receipts, reports, the
 * customer's pages) knows it exists.
 *
 * The scope is the shell's branch picker. All branches: the organisation's
 * setup. A branch: which of the organisation's its tills show, and the ones
 * it has of its own.
 *
 * Every order, the per-branch list, the hidden flag, each name and what the
 * till shows come from madar-shared (`./rule`); this page only lays them out.
 */
export function CombinedCategoriesPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const orgId = useOrgId();
  const { branchId } = useScope();
  const confirm = useConfirm();
  const enabled = !!orgId;

  const combinedQ = useListCombinedCategories(combinedListParams(orgId), { query: { enabled } });
  const categoriesQ = useListCategories({ org_id: orgId ?? "" }, { query: { enabled } });
  const itemsQ = useListMenuItems({ org_id: orgId ?? "" }, { query: { enabled } });
  const kindsQ = useListCategoryImages();
  const branchesQ = useListBranches({ org_id: orgId ?? "" }, { query: { enabled } });

  // The organisation's setup asks what the person holds; a branch's asks what they hold AT that branch.
  const general = useAuthz();
  const here = useAuthzAt(branchId);
  const authz = branchId ? here : general;
  const canCreate = authz.can(Cap.menuCategoriesCreate);
  const canEdit = authz.can(Cap.menuCategoriesEdit);
  const canDelete = authz.can(Cap.menuCategoriesDelete);

  const all = combinedQ.data ?? NONE;
  const categories = categoriesQ.data ?? NONE;
  const items = itemsQ.data ?? NONE;
  const kinds = kindsQ.data?.kinds ?? NONE;
  const branch = branchId ? branchesQ.data?.find((b) => b.id === branchId) : undefined;

  const ctx: RowContext = useMemo(
    () => ({ lang, categories, categoriesById: new Map(categories.map((c) => [c.id, c])), kinds }),
    [lang, categories, kinds],
  );

  // What a till shows: of a branch with no setup of its own (the organisation's), and of the branch the page is on.
  const lists = useMemo(() => {
    const tillOf = (at: string | null) => new Map<string, TillCombined>(tillCombined(all, at, categories, items, lang).map((s) => [s.id, s]));
    const organisationTill = tillOf(null);
    const rows = (listed: ListedCombined<CombinedCategory>[], till: Map<string, TillCombined>): CombinedRow[] =>
      listed.map((l) => ({ combined: l.combined, hidden: l.hidden, till: till.get(l.combined.id) }));
    if (!branchId) return { organisation: rows(listedCombined(all, null, lang), organisationTill), own: [] as CombinedRow[] };
    const { fromOrganisation, own } = branchListedCombined(all, branchId, lang);
    // One the branch hides is not on its tills at all, so "nothing to sell" is asked of the organisation's till.
    return { organisation: rows(fromOrganisation, organisationTill), own: rows(own, tillOf(branchId)) };
  }, [all, branchId, categories, items, lang]);

  const [dialog, setDialog] = useState<{ open: boolean; combined: CombinedCategory | null }>({ open: false, combined: null });
  const add = () => setDialog({ open: true, combined: null });
  const edit = (combined: CombinedCategory) => setDialog({ open: true, combined });

  const remove = async (row: CombinedRow) => {
    const name = rowName(row, lang);
    const ok = await confirm({
      title: t("menu.combined.deleteTitle", { name, defaultValue: "Delete {{name}}?" }),
      description: t("menu.combined.deleteConsequence", "The tills stop showing it. Its categories and their items stay as they are."),
      confirmLabel: t("common.delete", "Delete"),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteCombinedCategory(row.combined.id);
      toast.success(t("common.savedChanges", "Changes saved"));
      await invalidateCombined();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  if (!orgId) {
    return (
      <Page>
        <EmptyState icon={Store} title={t("menu.pickOrg", "Select an organization to manage its menu")} />
      </Page>
    );
  }

  const loading = combinedQ.isLoading || categoriesQ.isLoading || itemsQ.isLoading;
  const failed = combinedQ.isError ? combinedQ : categoriesQ.isError ? categoriesQ : itemsQ.isError ? itemsQ : null;
  const retry = () => {
    void combinedQ.refetch();
    void categoriesQ.refetch();
    void itemsQ.refetch();
  };

  const addButton = (testId: string) =>
    canCreate ? (
      <Button onClick={add} data-testid={testId}>
        <Plus className="size-4" />
        {branchId ? t("menu.combined.addHere", "Add for this branch") : t("menu.combined.add", "Add combined category")}
      </Button>
    ) : null;

  const listProps = { orgId, ctx, canEdit, canDelete, onEdit: edit, onDelete: (row: CombinedRow) => void remove(row) };

  return (
    <Page>
      <div className="space-y-6" data-testid="combined-categories-page" data-scope={branchId ? "branch" : "organisation"}>
        <PageHeader
          title={t("menu.combined.title", "Combined categories")}
          subtitle={t(
            "menu.combined.subtitle",
            "A shortcut for the POS: one box on the till that opens several categories at once. It shows only on the POS. The menu, receipts and reports do not change.",
          )}
          actions={!loading && !failed ? addButton("combined-add") : null}
        />

        {loading ? (
          <div className="space-y-2" data-testid="combined-loading">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : failed ? (
          <ErrorState
            title={t("menu.combined.loadFailed", "Couldn't load the combined categories")}
            message={getErrorMessage(failed.error)}
            onRetry={retry}
            retrying={combinedQ.isFetching || categoriesQ.isFetching || itemsQ.isFetching}
          />
        ) : !branchId ? (
          lists.organisation.length === 0 ? (
            <EmptyState
              icon={Combine}
              title={t("menu.combined.empty", "No combined categories yet")}
              description={t(
                "menu.combined.emptyDesc",
                "Make one to put several categories behind a single box on the till, such as Drinks for hot coffee, iced coffee and tea.",
              )}
              action={addButton("combined-add-empty")}
            />
          ) : (
            <section className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {canEdit
                  ? t("menu.combined.orderHint", "Drag to set the order. On the till, combined categories come before the categories themselves.")
                  : t("menu.combined.orderHintRead", "On the till, combined categories come before the categories themselves, in this order.")}
              </p>
              <CombinedReorderList {...listProps} branchId={null} rows={lists.organisation} testId="combined-org-list" />
            </section>
          )
        ) : (
          <>
            <section className="space-y-3" data-testid="combined-from-organisation">
              <SectionHeader
                title={t("menu.combined.fromOrg", "From the organisation")}
                description={t(
                  "menu.combined.fromOrgHint",
                  "These are edited under All branches. Here you choose which of them this branch's tills show.",
                )}
                count={lists.organisation.length}
              />
              {lists.organisation.length === 0 ? (
                <p className="rounded-lg border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                  {t("menu.combined.fromOrgEmpty", "The organisation has no combined categories yet. Switch to All branches to add one.")}
                </p>
              ) : (
                <OrganisationAtBranchList branchId={branchId} rows={lists.organisation} ctx={ctx} canEdit={canEdit} testId="combined-branch-org-list" />
              )}
            </section>

            <section className="space-y-3" data-testid="combined-own">
              <SectionHeader
                title={
                  branch
                    ? t("menu.combined.ownNamed", { branch: branch.name, defaultValue: "Only at {{branch}}" })
                    : t("menu.combined.own", "Only at this branch")
                }
                description={t("menu.combined.ownHint", "On the till, the organisation's come first, then this branch's own.")}
                count={lists.own.length}
              />
              {lists.own.length === 0 ? (
                <EmptyState
                  icon={Combine}
                  title={t("menu.combined.ownEmpty", "This branch has none of its own")}
                  description={t("menu.combined.ownEmptyDesc", "Add one when this branch sells in a way the others do not.")}
                  action={addButton("combined-add-empty")}
                />
              ) : (
                <CombinedReorderList {...listProps} branchId={branchId} rows={lists.own} testId="combined-branch-own-list" />
              )}
            </section>
          </>
        )}
      </div>

      <CombinedDialog
        orgId={orgId}
        branchId={branchId}
        combined={dialog.combined}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        categories={categories}
        items={items}
        kinds={kinds}
      />
    </Page>
  );
}
