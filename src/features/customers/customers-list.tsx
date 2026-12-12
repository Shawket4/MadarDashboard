/**
 * The one list of people. The Customers page draws it over everybody; the
 * Loyalty → Members tab draws the same list locked to members. One search box,
 * one load-more window, one export, one sheet per person.
 *
 * Which endpoint it reads follows what the viewer may see (`peopleSource`):
 * `/customers` for anyone with `customers.view`, the loyalty members endpoint
 * for someone who holds only `loyalty.members.list` — who then gets exactly
 * the columns the members list always had and nothing about orders or spend.
 */
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Star, Users, Wallet } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { PeopleList } from "@/components/app/people-list";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  listCustomers,
  getListCustomersQueryKey,
  getListLoyaltyMembersQueryKey,
  listLoyaltyMembers,
  useGetLoyaltySettings,
  useListCustomers,
  useListLoyaltyMembers,
} from "@/data/api/generated/api";
import { useAuthz } from "@/data/authz/use-authz";
import { queryClient } from "@/data/api/query";
import { useOrgId } from "@/hooks/use-org-id";
import { GoogleObjectDialog } from "@/features/loyalty/admin/members/google-object-dialog";
import { currencyLabel, modeOf } from "@/features/loyalty/shared/util";
import { OrderDetailSheet } from "@/features/orders/order-detail-sheet";
import { useExportLogo } from "@/hooks/use-export-logo";
import { pagingFrom, useSearchInput, type ListFilters } from "@/data/scope/use-list-filters";
import { ClearFiltersButton } from "@/components/app/clear-filters-button";
import type { customersSearch } from "./search";
import { usePaging } from "@/hooks/use-paging";
import { cutPage } from "@/lib/paging";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { EXPORT_REQUEST, fetchAllByCursor } from "@/lib/export-all";
import { fmtDate, fmtMoney, fmtNumber } from "@/lib/format";
import { formatPhoneDisplay } from "@/lib/phone";

import { peopleAccess, peopleSource } from "./access";
import { CustomerDetailSheet } from "./customer-detail-sheet";
import { customersListParams, prefetchCustomer } from "./queries";
import { PAGED_BY_OFFSET, keepWhilePaging } from "@/data/api/keep-while-paging";
import { SOURCES, byLatestActivity, isSource, rowOfCustomer, rowOfMember, type CustomerSource, type PersonRow } from "./util";

const ALL = "all";

export function CustomersList({
  membersOnly = false,
  branchId = null,
  openId,
  onOpenIdChange,
  filters,
}: {
  /** URL-bound filters (the Customers page); without them the list keeps its own. */
  filters?: ListFilters<typeof customersSearch.spec>;
  /** Locked to loyalty members — the Loyalty → Members tab. */
  membersOnly?: boolean;
  /** The branch whose program a member's balance is read under (Members tab). */
  branchId?: string | null;
  /** The person whose sheet is open. The caller owns it so "Add" can open one. */
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const access = peopleAccess(useAuthz());
  const orgId = useOrgId();
  const source = peopleSource(access, membersOnly);
  const fromCustomers = source === "customers";

  // Search + filters: in the URL when the page passes `filters`, local otherwise.
  const [localQ, setLocalQ] = useState("");
  const [localMembers, setLocalMembers] = useState(false);
  const [localFrom, setLocalFrom] = useState<CustomerSource | null>(null);
  const [search, setSearch] = useSearchInput(filters ? filters.values.q : localQ, (v) => (filters ? filters.set({ q: v }) : setLocalQ(v)), 300);
  const q = (filters ? filters.values.q : localQ).trim();
  const onlyMembers = filters ? filters.values.members : localMembers;
  const setOnlyMembers = (v: boolean) => (filters ? filters.set({ members: v }) : setLocalMembers(v));
  const from: CustomerSource | null = filters ? (isSource(filters.values.from) ? filters.values.from : null) : localFrom;
  const setFrom = (v: CustomerSource | null) => (filters ? filters.set({ from: v ?? "all" }) : setLocalFrom(v));
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState<{ id: string; name: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();
  const membersSwitchId = useId();

  // Points or orders, and whether the shop runs a program at all — only for
  // someone who may read it; otherwise the badge alone says "member".
  const program = useGetLoyaltySettings(branchId ? { branch_id: branchId } : {}, {
    query: { enabled: fromCustomers && access.canReadProgram },
  });
  const mode = program.data ? modeOf(program.data) : null;
  const showBalance = fromCustomers && mode !== null && (membersOnly || program.data?.enabled === true);

  const member = membersOnly || onlyMembers ? true : undefined;
  const memberFilters = { ...(branchId ? { branch_id: branchId } : {}), ...(q ? { q } : {}) };

  // The server pages (limit / offset): the page is in the URL with the
  // filters when the page passes them, and a new search or filter starts over.
  const paging = usePaging({ url: filters ? pagingFrom(filters) : undefined, resetKey: `${q}|${member ?? ""}|${from ?? ""}` });
  // One builder for the list AND the sidebar prefetch (queries.ts). Paging
  // keeps the rows on screen; a new search or filter shows the skeletons.
  const customerParams = customersListParams({ q, member, from }, paging.page, paging.size);
  const { limit: _limit, offset: _offset, ...customerFilters } = customerParams;
  const memberParams = { ...memberFilters, limit: paging.size, offset: (paging.page - 1) * paging.size };
  const customers = useListCustomers(customerParams, {
    query: { enabled: fromCustomers, placeholderData: keepWhilePaging(getListCustomersQueryKey(customerParams), PAGED_BY_OFFSET) },
  });
  const members = useListLoyaltyMembers(memberParams, {
    query: { enabled: source === "members", placeholderData: keepWhilePaging(getListLoyaltyMembersQueryKey(memberParams), PAGED_BY_OFFSET) },
  });
  const list = fromCustomers ? customers : members;

  // The customers endpoint counts nothing: one row past the page says more follow.
  const customersPage = useMemo(() => cutPage(customers.data, paging.size), [customers.data, paging.size]);
  const rows = useMemo<PersonRow[]>(
    () =>
      fromCustomers
        ? customersPage.rows.map((c) => rowOfCustomer(c, mode))
        : (members.data?.members ?? []).map(rowOfMember),
    [fromCustomers, customersPage, members.data, mode],
  );
  const total = fromCustomers ? undefined : members.data?.total;

  const columns = useMemo<ColumnDef<PersonRow>[]>(() => {
    const dash = <span className="text-muted-foreground">—</span>;
    const balanceOf = (r: PersonRow) =>
      r.balance === null || !r.mode ? dash : `${fmtNumber(r.balance)} ${currencyLabel(r.mode, r.balance)}`;

    const name: ColumnDef<PersonRow> = {
      id: "name",
      header: t("customers.name", "Name"),
      meta: { phone: "title", label: t("customers.name", "Name") },
      cell: ({ row }) => (
        <span className="flex min-w-0 items-center gap-2" data-testid="customer-row">
          <span dir="auto" className="truncate font-medium">
            {row.original.name}
          </span>
          {/* In the Members tab every row is one; the badge would be noise. */}
          {row.original.isMember && !membersOnly ? (
            <StatusPill tone="accent" size="sm" icon={Star}>
              {t("customers.member", "Member")}
            </StatusPill>
          ) : null}
        </span>
      ),
    };
    const phone: ColumnDef<PersonRow> = {
      id: "phone",
      header: t("customers.phone", "Phone"),
      meta: { label: t("customers.phone", "Phone") },
      cell: ({ row }) =>
        row.original.phone ? (
          <bdi dir="ltr" className="font-mono text-sm whitespace-nowrap">
            {formatPhoneDisplay(row.original.phone)}
          </bdi>
        ) : (
          dash
        ),
    };
    const balance: ColumnDef<PersonRow> = {
      id: "balance",
      header: t("loyalty.balance", "Balance"),
      meta: { label: t("loyalty.balance", "Balance"), numeric: true },
      cell: ({ row }) => balanceOf(row.original),
    };

    if (!fromCustomers) {
      return [
        name,
        phone,
        balance,
        {
          id: "progress",
          header: t("loyalty.progress", "To next reward"),
          meta: { label: t("loyalty.progress", "To next reward") },
          cell: ({ row }) => {
            const m = row.original.member;
            if (!m) return dash;
            return m.can_redeem ? (
              <StatusPill tone="success">{t("loyalty.rewardReady", "Reward earned")}</StatusPill>
            ) : (
              <span className="text-sm text-muted-foreground">
                <bdi className="font-mono tabular-nums">{m.points_to_next_reward}</bdi>{" "}
                {currencyLabel(row.original.mode ?? "points", m.points_to_next_reward)}
              </span>
            );
          },
        },
        {
          id: "joined",
          header: t("loyalty.joined", "Joined"),
          meta: { label: t("loyalty.joined", "Joined"), numeric: true },
          cell: ({ row }) => (row.original.member ? fmtDate(row.original.member.enrolled_at) : dash),
        },
      ];
    }

    return [
      name,
      phone,
      ...(showBalance ? [balance] : []),
      {
        id: "source",
        header: t("customers.source.label", "Came from"),
        meta: { label: t("customers.source.label", "Came from"), phone: "hidden" },
        cell: ({ row }) => {
          const s = row.original.customer?.source;
          return isSource(s) ? <span className="text-sm text-muted-foreground">{t(`customers.source.${s}`)}</span> : dash;
        },
      },
      {
        id: "orders",
        header: t("customers.orders", "Orders"),
        meta: { numeric: true, label: t("customers.orders", "Orders") },
        cell: ({ row }) => fmtNumber(row.original.customer?.orders_count ?? 0),
      },
      {
        id: "spent",
        header: t("customers.totalSpent", "Total spent"),
        meta: { numeric: true, label: t("customers.totalSpent", "Total spent") },
        cell: ({ row }) => fmtMoney(row.original.customer?.total_spent ?? 0),
      },
      {
        id: "lastVisit",
        header: t("customers.lastVisit", "Last visit"),
        meta: { numeric: true, label: t("customers.lastVisit", "Last visit") },
        cell: ({ row }) => (row.original.customer?.last_order_at ? fmtDate(row.original.customer.last_order_at) : dash),
      },
    ];
  }, [t, fromCustomers, membersOnly, showBalance]);

  // The file must not inherit the window on screen: it walks the same endpoint
  // under the same search and filters, from the top.
  //
  // Customers are walked oldest first (`sort=created`), an order no activity
  // changes, then put back in the list's order (latest activity first). Walked
  // in the list's own order, a customer who ordered mid-export moved up a page:
  // they repeated in the file and pushed another out of it (sweep WEB-U14).
  // Members come newest-joined first. Both walk by a keyset cursor (`after`,
  // the last row's place in that order), so a row that leaves the list
  // mid-walk (merged, erased, out of the programme) pushes nobody out of the
  // file, as it could with offsets (review F6).
  const handleExport = async () => {
    setExporting(true);
    try {
      const people = fromCustomers
        ? (
            await fetchAllByCursor(
              async (after, limit, offset) => ({
                rows: await listCustomers(
                  { ...customerFilters, sort: "created", limit, offset, ...(after ? { after } : {}) },
                  EXPORT_REQUEST,
                ),
              }),
              (c) => `${c.created_at},${c.id}`,
            )
          )
            .sort(byLatestActivity)
            .map((c) => rowOfCustomer(c, mode))
        : (
            await fetchAllByCursor(
              async (after, limit, offset) => {
                const res = await listLoyaltyMembers({ ...memberFilters, limit, offset, ...(after ? { after } : {}) }, EXPORT_REQUEST);
                return { rows: res.members, total: res.total };
              },
              (m) => `${m.enrolled_at},${m.id}`,
            )
          ).map(rowOfMember);

      const yesNo = (v: boolean) => (v ? t("common.yes", "Yes") : t("common.no", "No"));
      const balanceCols: ExcelColumn<PersonRow>[] = [
        { header: t("loyalty.balance", "Balance"), accessor: (r) => r.balance, type: "integer", width: 12 },
        { header: t("loyalty.balanceUnit", "Unit"), accessor: (r) => (r.mode && r.balance !== null ? currencyLabel(r.mode) : ""), type: "text", width: 12 },
      ];
      const cols: ExcelColumn<PersonRow>[] = [
        { header: t("customers.name", "Name"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: t("customers.phone", "Phone"), accessor: (r) => formatPhoneDisplay(r.phone), type: "text", width: 20 },
        ...(fromCustomers
          ? [
              ...(membersOnly ? [] : [{ header: t("customers.member", "Member"), accessor: (r: PersonRow) => yesNo(r.isMember), type: "text" as const, width: 10 }]),
              ...(showBalance ? balanceCols : []),
              {
                header: t("customers.source.label", "Came from"),
                accessor: (r: PersonRow) => (isSource(r.customer?.source) ? t(`customers.source.${r.customer.source}`) : ""),
                type: "text" as const,
                width: 16,
              },
              { header: t("customers.orders", "Orders"), accessor: (r: PersonRow) => r.customer?.orders_count ?? 0, type: "integer" as const, width: 10 },
              { header: t("customers.totalSpent", "Total spent"), accessor: (r: PersonRow) => r.customer?.total_spent ?? 0, type: "money" as const, width: 16 },
              { header: t("customers.lastVisit", "Last visit"), accessor: (r: PersonRow) => r.customer?.last_order_at ?? null, type: "date" as const, width: 16 },
            ]
          : [
              ...balanceCols,
              {
                header: t("loyalty.progress", "To next reward"),
                accessor: (r: PersonRow) =>
                  !r.member
                    ? ""
                    : r.member.can_redeem
                      ? t("loyalty.rewardReady", "Reward earned")
                      : `${r.member.points_to_next_reward} ${currencyLabel(r.mode ?? "points", r.member.points_to_next_reward)}`,
                type: "text" as const,
                width: 20,
              },
              { header: t("loyalty.joined", "Joined"), accessor: (r: PersonRow) => r.member?.enrolled_at ?? null, type: "date" as const, width: 16 },
            ]),
      ];
      const title = membersOnly ? t("loyalty.members", "Members") : t("customers.title", "Customers");
      await exportFile({
        filename: membersOnly ? "Madar-Loyalty-Members" : "Madar-Customers",
        logoUrl,
        sheets: [
          {
            name: title,
            title,
            subtitle: q || undefined,
            rows: people as unknown as Record<string, unknown>[],
            columns: cols as unknown as ExcelColumn<Record<string, unknown>>[],
          },
        ],
      });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  if (!source) return null;

  const filtered = !!q || onlyMembers || from !== null;
  const noun = membersOnly
    ? {
        none: t("loyalty.noMembers", "No members yet"),
        noneHint: t("loyalty.noMembersHint", "Customers join by scanning the counter code."),
        noMatch: t("loyalty.noMembersMatch", "No members match that search"),
      }
    : {
        none: t("customers.empty", "No customers yet"),
        noneHint: t("customers.emptyHint", "Customers added at the till or here appear in this list."),
        noMatch: t("customers.emptySearch", "No customers match"),
      };

  return (
    <>
      <PeopleList
        layout="above"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("customers.searchPlaceholder", "Search by name or phone"),
          className: "sm:max-w-xs",
        }}
        filters={
          fromCustomers ? (
            <>
              <Select value={from ?? ALL} onValueChange={(v) => setFrom(isSource(v) ? v : null)}>
                <SelectTrigger className="w-full sm:w-44" aria-label={t("customers.source.label", "Came from")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("customers.source.all", "Any source")}</SelectItem>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`customers.source.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {membersOnly ? null : (
                <div className="flex items-center gap-2">
                  <Switch id={membersSwitchId} checked={onlyMembers} onCheckedChange={setOnlyMembers} />
                  <Label htmlFor={membersSwitchId} className="font-normal">
                    {t("customers.membersOnly", "Members only")}
                  </Label>
                </div>
              )}
              {filters ? <ClearFiltersButton filters={filters} /> : null}
            </>
          ) : undefined
        }
        actions={<ExportButton onExport={handleExport} rowCount={total} loading={exporting} disabled={rows.length === 0} className="shrink-0" />}
        columns={columns}
        data={rows}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        getRowId={(r) => r.id}
        onRowClick={(r) => onOpenIdChange(r.id)}
        onRowPrefetch={(r) => prefetchCustomer(queryClient, r.id, { access, orgId, branchId, isMember: r.isMember })}
        selectedRowId={openId}
        hideViewOptions
        serverPaging={{ ...paging, ...(fromCustomers ? { hasMore: customersPage.hasMore } : { total }) }}
        rowActions={
          // Platform only: it reads Madar's plumbing out of Google in Google's
          // own vocabulary. The endpoint refuses everyone else too.
          access.canInspectWallet
            ? (r) =>
                r.isMember ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("loyalty.googleObject", "Google Wallet object")}
                    onClick={() => setInspecting({ id: r.id, name: r.name })}
                  >
                    <Wallet className="size-4" />
                  </Button>
                ) : null
            : undefined
        }
        emptyState={
          <EmptyState
            icon={Users}
            title={filtered ? noun.noMatch : noun.none}
            description={filtered ? t("customers.emptySearchHint", "Try another name or phone number, or clear the filters.") : noun.noneHint}
          />
        }
      />

      <CustomerDetailSheet
        customerId={openId}
        branchId={branchId}
        onOpenChange={(o) => !o && onOpenIdChange(null)}
        onOpenOrder={setOpenOrder}
        onSwitch={onOpenIdChange}
      />
      <OrderDetailSheet
        orderId={openOrder}
        open={!!openOrder}
        onOpenChange={(o) => !o && setOpenOrder(null)}
        onSwitchOrder={setOpenOrder}
      />
      {access.canInspectWallet ? (
        <GoogleObjectDialog
          memberId={inspecting?.id ?? null}
          memberName={inspecting?.name ?? ""}
          onOpenChange={(o) => !o && setInspecting(null)}
        />
      ) : null}
    </>
  );
}
