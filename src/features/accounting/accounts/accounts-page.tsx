/**
 * Accounting > Chart of accounts: every account grouped by type, in code order,
 * with its signed balance and where it is used. Anyone with `accounting.read`
 * sees it; `accounting.settings.edit` adds, edits, archives and deletes.
 */
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Archive, ArchiveRestore, Info, Pencil, Plus, Trash2 } from "lucide-react";

import { useConfirm } from "@/components/app/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Page, PageHeader } from "@/components/app/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { deleteAccount, updateAccount, useListAccounts } from "@/data/api/generated/api";
import type { Account } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useLang } from "@/components/inputs/use-lang";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtMoney } from "@/lib/format";
import { AccountDialog } from "./account-dialog";
import { ACCOUNT_TYPES, accErrorMessage, accountName, invalidateAccounting, subtypeWord } from "./lib";

/** An account can be deleted only when nothing used it and no mapping points at it. */
export const canDeleteAccount = (a: Pick<Account, "used" | "mapped_roles">): boolean => !a.used && a.mapped_roles.length === 0;

export function AccountsPage() {
  const { t } = useTranslation();
  const { lang } = useLang();
  const orgId = useOrgId() ?? "";
  const authz = useAuthz();
  const canEdit = authz.can(Cap.accountingSettingsEdit);
  const confirm = useConfirm();
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<{ account: Account | null } | null>(null);
  const q = useListAccounts(orgId, { include_archived: showArchived }, { query: { enabled: !!orgId } });

  const groups = useMemo(() => {
    const all = [...(q.data ?? [])].sort((a, b) => a.code.localeCompare(b.code, "en", { numeric: true }));
    return ACCOUNT_TYPES.map((ty) => ({ type: ty, rows: all.filter((a) => a.type === ty) })).filter((g) => g.rows.length > 0);
  }, [q.data]);

  const roleWords = (a: Account) => a.mapped_roles.map((r) => t(`accounting.roles.${r}`, r));

  const toggleArchive = async (a: Account) => {
    try {
      await updateAccount(a.id, { is_active: !a.is_active });
      await invalidateAccounting();
      toast.success(t("accounting.toast.saved", "Saved."));
    } catch (e) {
      toast.error(accErrorMessage(e));
    }
  };

  const remove = async (a: Account) => {
    const ok = await confirm({
      title: t("accounting.accounts.deleteTitle", "Delete {{name}}?", { name: accountName(a, lang) }),
      description: t("accounting.accounts.deleteBody", "Nothing has been booked to it. This cannot be undone."),
      confirmLabel: t("common.delete", "Delete"),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAccount(a.id);
      await invalidateAccounting();
      toast.success(t("accounting.toast.deleted", "Deleted."));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <Page>
      <PageHeader
        title={t("nav.accAccounts", "Chart of accounts")}
        actions={
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={showArchived} onCheckedChange={setShowArchived} aria-label={t("accounting.accounts.showArchived", "Show archived")} />
              {t("accounting.accounts.showArchived", "Show archived")}
            </label>
            {canEdit ? (
              <Button onClick={() => setDialog({ account: null })}>
                <Plus className="size-4" /> {t("accounting.accounts.new", "New account")}
              </Button>
            ) : null}
          </div>
        }
      />
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : groups.length === 0 ? (
        <EmptyState title={t("accounting.accounts.empty", "No accounts yet.")} />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.type} aria-label={t(`accounting.accountTypes.${g.type}`, g.type)} data-testid={`type-${g.type}`}>
              <h2 className="mb-2 text-base font-semibold">{t(`accounting.accountTypes.${g.type}`, g.type)}</h2>
              <Card className="overflow-x-auto p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">{t("accounting.common.code", "Code")}</TableHead>
                      <TableHead>{t("accounting.accounts.name", "Name")}</TableHead>
                      <TableHead>{t("accounting.accounts.subtype", "Kind")}</TableHead>
                      <TableHead className="text-end">{t("accounting.common.balance", "Balance")}</TableHead>
                      <TableHead>{t("accounting.accounts.usedIn", "Used in")}</TableHead>
                      {canEdit ? <TableHead className="w-40"><span className="sr-only">{t("accounting.accounts.actions", "Actions")}</span></TableHead> : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {g.rows.map((a) => {
                      const roles = roleWords(a);
                      const deletable = canDeleteAccount(a);
                      const why = a.used ? t("errors.codes.ACC_ACCOUNT_USED", "This account has entries. Archive it instead.") : t("errors.codes.ACC_ACCOUNT_MAPPED", "This account is used in the account mapping. Change the mapping first.");
                      return (
                        <TableRow key={a.id} data-testid="account-row" className={a.is_active ? undefined : "opacity-60"}>
                          <TableCell className="tabular" dir="ltr">{a.code}</TableCell>
                          <TableCell>
                            {accountName(a, lang)}
                            {!a.is_active ? <Badge variant="outline" className="ms-2">{t("accounting.accounts.archived", "Archived")}</Badge> : null}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{subtypeWord(t, a.subtype)}</TableCell>
                          <TableCell className="tabular text-end">{fmtMoney(a.balance)}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {a.used ? <Badge variant="secondary">{t("accounting.accounts.used", "Used")}</Badge> : null}
                              {roles.length > 0 ? <Badge variant="outline">{t("accounting.accounts.mappedTo", "Mapped to: {{roles}}", { roles: roles.join(t("common.listSeparator", ", ")) })}</Badge> : null}
                            </div>
                          </TableCell>
                          {canEdit ? (
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button variant="ghost" size="icon-sm" aria-label={t("common.edit", "Edit")} onClick={() => setDialog({ account: a })}><Pencil className="size-4" /></Button>
                                <Button variant="ghost" size="icon-sm" aria-label={a.is_active ? t("accounting.accounts.archive", "Archive") : t("accounting.accounts.unarchive", "Restore")} onClick={() => void toggleArchive(a)}>
                                  {a.is_active ? <Archive className="size-4" /> : <ArchiveRestore className="size-4" />}
                                </Button>
                                {deletable ? (
                                  <Button variant="ghost" size="icon-sm" aria-label={t("common.delete", "Delete")} onClick={() => void remove(a)}><Trash2 className="size-4" /></Button>
                                ) : (
                                  <span className="inline-flex size-8 items-center justify-center text-muted-foreground" title={why} role="img" aria-label={why}><Info className="size-4" /></span>
                                )}
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            </section>
          ))}
        </div>
      )}
      {dialog ? <AccountDialog open onOpenChange={(o) => { if (!o) setDialog(null); }} account={dialog.account} /> : null}
    </Page>
  );
}
