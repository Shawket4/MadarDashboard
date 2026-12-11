import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { BriefcaseBusiness, GitBranch, Pencil, Plus, Shield, Trash2, Users as UsersIcon } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Page, PageHeader } from "@/components/app/page";
import { StatusPill } from "@/components/app/status-pill";
import { EmptyState } from "@/components/app/empty-state";
import { DataTable } from "@/components/app/data-table";
import { StatCard } from "@/components/app/stat-card";
import { ExportButton } from "@/components/app/export-button";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserDialog } from "./user-dialog";
import { BranchAssignDialog } from "./branch-assign-dialog";
import { RowAction } from "./row-action";
import { PersonAccessSheet } from "@/features/access/person-access-sheet";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { accountReach, invalidateUsers } from "./util";
import { deleteUser, useLinkableUsers, useListUsers } from "@/data/api/generated/api";
import { AddEmployeeDialog } from "@/features/dawam/add-employees";
import { useOrgModules } from "@/hooks/use-org-modules";
import type { UserPublic, UserRole } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { initials } from "@/lib/format";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { usePageSearch } from "@/data/scope/use-page-search";
import { useAuthStore } from "@/data/stores/auth.store";

export function UsersPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const confirm = useConfirm();

  // `/users` is unpaginated, so the table holds every account in scope and the
  // export has nothing extra to fetch.
  const list = useListUsers({ org_id: orgId || undefined }, { query: { enabled: !!orgId } });
  const users = useMemo(() => list.data ?? [], [list.data]);

  const logoUrl = useExportLogo();
  const [exporting, setExporting] = useState(false);

  const authz = useAuthz();
  // Edit and Delete only where the server would allow them (accountReach): no
  // Delete on your own row, nothing on people above you, and a row opens the
  // dialog only when its Edit is offered.
  const me = useAuthStore((st) => st.user);
  const canEdit = (u: UserPublic) => authz.can(Cap.staffUsersEdit) && accountReach(me, u).edit;
  const canDelete = (u: UserPublic) => authz.can(Cap.staffUsersDelete) && accountReach(me, u).delete;
  // Branch assignments are access: the server asks for staff.users.edit, then
  // staff.permissions.edit and dominance (never your own account, only someone
  // below you). The dialog lists the branches GET /branches gives the viewer,
  // which for a branch manager are their own.
  const canAssign = (u: UserPublic) =>
    (u.role === "branch_manager" || u.role === "teller" || u.role === "waiter" || u.role === "kitchen") &&
    authz.can(Cap.staffUsersEdit) &&
    authz.can(Cap.staffPermissionsEdit) &&
    !!me &&
    u.id !== me.id &&
    accountReach(me, u).edit;
  const [s, update] = usePageSearch<{ edit: string; branches: string; access: string }>();
  const accessUser = s.access ? (users.find((u) => u.id === s.access) ?? null) : null;
  const editId = s.edit ?? null;
  const found = editId && editId !== "new" ? (users.find((u) => u.id === editId) ?? null) : null;
  // A link to someone the viewer may not edit opens nothing.
  const editing = found && canEdit(found) ? found : null;
  const dlgOpen = editId === "new" || !!editing;
  const branchFound = s.branches ? (users.find((u) => u.id === s.branches) ?? null) : null;
  const branchUser = branchFound && canAssign(branchFound) ? branchFound : null;

  // "Make employee" (Phase A): a POS user is not an employee until someone
  // says so. Offered only where Dawam is on, to someone who may add staff,
  // for users who aren't employees yet (the server's linkable list).
  const dawamOn = useOrgModules().includes("dawam");
  const canMakeEmployee = dawamOn && authz.can(Cap.hrStaffCreate);
  const linkable = useLinkableUsers({ query: { enabled: canMakeEmployee } }).data;
  const linkableIds = useMemo(() => new Set((linkable ?? []).map((l) => l.user_id)), [linkable]);
  const [makeEmployee, setMakeEmployee] = useState<string | null>(null);

  const remove = async (u: UserPublic) => {
    if (await confirm({ title: t("users.deleteTitle", { name: u.name, defaultValue: `Delete ${u.name}'s account?` }), description: t("users.deleteDescription", "They can no longer sign in to the dashboard or the POS. Their past orders and shifts stay on record."), destructive: true, confirmLabel: t("common.delete", "Delete") })) {
      try { await deleteUser(u.id); void invalidateUsers(); toast.success(t("users.deletedToast", "User deleted")); } catch (e) { toast.error(getErrorMessage(e)); }
    }
  };

  const roleCount = (r: UserRole) => users.filter((u) => u.role === r).length;

  const columns = useMemo<ColumnDef<UserPublic>[]>(
    () => [
      {
        accessorKey: "name", header: t("common.name", "Name"), meta: { label: t("common.name", "Name"), phone: "title" },
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <Avatar className="size-8 shrink-0"><AvatarFallback className="text-xs">{initials(row.original.name)}</AvatarFallback></Avatar>
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{row.original.name}</p><p className="truncate text-xs text-muted-foreground">{row.original.email ?? "—"}</p></div>
          </div>
        ),
      },
      { accessorKey: "phone", header: t("users.phone", "Phone"), meta: { label: t("users.phone", "Phone"), numeric: true, align: "start" }, cell: ({ row }) => <span dir="ltr">{row.original.phone ?? "—"}</span> },
      { accessorKey: "role", header: t("users.role", "Role"), meta: { label: t("users.role", "Role") }, cell: ({ row }) => <Badge variant="secondary">{t(`roles.${row.original.role}`, row.original.role)}</Badge> },
      {
        accessorKey: "is_active", header: t("common.status", "Status"),
        meta: { label: t("common.status", "Status") },
        cell: ({ row }) => row.original.is_active
          ? <StatusPill tone="success">{t("common.active", "Active")}</StatusPill>
          : <StatusPill tone="neutral">{t("common.inactive", "Inactive")}</StatusPill>,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, update],
  );

  const handleExport = async () => {
    const cols: ExcelColumn<UserPublic>[] = [
      { header: t("common.name", "Name"), accessor: (u) => u.name, type: "text", width: 28 },
      { header: t("auth.email", "Email"), accessor: (u) => u.email ?? "—", type: "text", width: 30 },
      { header: t("users.phone", "Phone"), accessor: (u) => u.phone ?? "—", type: "text", width: 18 },
      { header: t("users.role", "Role"), accessor: (u) => t(`roles.${u.role}`, u.role), type: "text", width: 18 },
      { header: t("common.status", "Status"), accessor: (u) => (u.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
    ];
    setExporting(true);
    try {
      await exportFile({ filename: "Madar-Users", logoUrl, sheets: [{ name: t("users.title", "Users"), title: t("users.title", "Users"), rows: users as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  if (!orgId) return <Page><PageHeader title={t("users.title", "Users")} /><EmptyState icon={UsersIcon} title={t("users.pickOrg", "Select an organization")} /></Page>;

  const rowActions = (u: UserPublic) => {
    const assignable = canAssign(u);
    return (
      <>
        {authz.can(Cap.staffPermissionsRead) ? (
          <RowAction label={t("users.permissions", "Manage permissions")} onClick={() => update({ access: u.id })}><Shield className="size-4" /></RowAction>
        ) : null}
        {assignable ? <RowAction label={t("users.assignBranches", "Assign branches")} onClick={() => update({ branches: u.id })}><GitBranch className="size-4" /></RowAction> : null}
        {canMakeEmployee && linkableIds.has(u.id) ? (
          <RowAction label={t("dawam.makeEmployee", "Make employee")} onClick={() => setMakeEmployee(u.id)}><BriefcaseBusiness className="size-4" /></RowAction>
        ) : null}
        {canEdit(u) ? <RowAction label={t("common.edit", "Edit")} onClick={() => update({ edit: u.id })}><Pencil className="size-4" /></RowAction> : null}
        {canDelete(u) ? <RowAction destructive label={t("common.delete", "Delete")} onClick={() => void remove(u)}><Trash2 className="size-4" /></RowAction> : null}
      </>
    );
  };

  return (
    <Page>
      <PageHeader
        title={t("users.title", "Users")}
        subtitle={t("users.subtitle", "Manage staff accounts and access")}
        actions={<><ExportButton onExport={handleExport} rowCount={users.length} loading={exporting} disabled={!users.length} /><Button onClick={() => update({ edit: "new" })}><Plus className="size-4" /> {t("common.new", "New")}</Button></>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("users.totalUsers", "Total Users")} value={users.length} loading={list.isLoading} />
        <StatCard label={t("users.orgAdmins", "Org Admins")} value={roleCount("org_admin")} loading={list.isLoading} />
        <StatCard label={t("users.branchManagers", "Branch Managers")} value={roleCount("branch_manager")} loading={list.isLoading} />
        <StatCard label={t("users.tellers", "Tellers")} value={roleCount("teller")} loading={list.isLoading} />
      </div>
      <DataTable
        columns={columns}
        data={users}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        rowActions={rowActions}
        getRowId={(u) => u.id}
        onRowClick={(u) => update({ edit: u.id })}
        isRowClickable={canEdit}
        searchPlaceholder={t("common.search", "Search…")}
        emptyState={<EmptyState icon={UsersIcon} title={t("users.empty", "Staff accounts you add appear here")} />}
      />
      {dlgOpen ? <UserDialog orgId={orgId} user={editing} open={dlgOpen} onOpenChange={(o) => { if (!o) update({ edit: undefined }); }} /> : null}
      {accessUser ? <PersonAccessSheet user={accessUser} open onOpenChange={(o) => { if (!o) update({ access: undefined }); }} /> : null}
      {makeEmployee ? <AddEmployeeDialog userId={makeEmployee} onOpenChange={(o) => { if (!o) setMakeEmployee(null); }} /> : null}
      {branchUser ? <BranchAssignDialog user={branchUser} open onOpenChange={(o) => { if (!o) update({ branches: undefined }); }} /> : null}
    </Page>
  );
}
