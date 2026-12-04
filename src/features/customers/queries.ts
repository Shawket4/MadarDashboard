import type { QueryClient } from "@tanstack/react-query";

import {
  getGetLoyaltySettingsQueryOptions,
  getGetCustomerQueryOptions,
  getGetLoyaltyMemberQueryOptions,
  getListBranchesQueryOptions,
  getListCustomerAddressesQueryOptions,
  getListCustomerBookingsQueryOptions,
  getListCustomersQueryOptions,
} from "@/data/api/generated/api";
import type { ListCustomersParams } from "@/data/api/generated/models";
import type { PrefetchCtx } from "@/lib/route-prefetch";
import { cachedAuthz } from "@/features/reports/queries";
import { Cap } from "@/generated/capabilities";
import type { PeopleAccess } from "./access";
import { getPageSize, listPageSize, pageWindow } from "@/lib/paging";
import { customersSearch } from "./search";
import { isSource, type CustomerSource } from "./util";

/**
 * The customers list request, built in ONE place: the list reads it and the
 * sidebar prefetch warms it, so both ask for the same cache key. One page of
 * `size` rows: the endpoint counts nothing, so a row more is asked for and
 * its presence says a next page exists (`lib/paging` `pageWindow`).
 */
export function customersListParams(
  f: { q: string; member: boolean | undefined; from: CustomerSource | null },
  page: number,
  size: number,
): ListCustomersParams {
  return { q: f.q.trim() || undefined, member: f.member, source: f.from ?? undefined, ...pageWindow(page, size) };
}

/**
 * The most bookings `/customers/{id}/bookings` answers in one request
 * (MadarRust `customers/handlers.rs` `list_customer_bookings`): the largest
 * page size itself, so at 200 a page the row that says "more follow" cannot be
 * asked for (`lib/paging` `pageWindow`'s `max`).
 */
export const CUSTOMER_BOOKINGS_MAX = 200;

/** A customer's bookings, one page of the sheet's Bookings section (as `customersListParams`). */
export const customerBookingsParams = (page: number, size: number) => pageWindow(page, size, CUSTOMER_BOOKINGS_MAX);

/**
 * Hover/focus on something that opens a person: every query the customer
 * sheet fires on open, under the same capability gates. `isMember` unknown
 * (a name link) leaves the card to the sheet, which asks once the customer says.
 */
export function prefetchCustomer(
  qc: QueryClient,
  id: string,
  { access, orgId, branchId = null, isMember }: { access: PeopleAccess; orgId: string | null; branchId?: string | null; isMember?: boolean },
): void {
  if (access.canViewCustomers) {
    void qc.prefetchQuery(getGetCustomerQueryOptions(id));
    if (access.canViewAddresses) void qc.prefetchQuery(getListCustomerAddressesQueryOptions(id));
    void qc.prefetchQuery(getListCustomerBookingsQueryOptions(id, customerBookingsParams(1, getPageSize())));
    if (orgId) void qc.prefetchQuery(getListBranchesQueryOptions({ org_id: orgId }));
  }
  if (access.canViewMember && (access.canViewCustomers ? isMember === true : true)) {
    void qc.prefetchQuery(getGetLoyaltyMemberQueryOptions(id, branchId ? { branch_id: branchId } : undefined));
  }
}

/**
 * Sidebar/palette intent: the list as the page opens it (remembered filters,
 * first window). The nav entry needs `customers.view`, so it reads `/customers`.
 * The loyalty program (points or stamps, for the balance column) only for who
 * may read it, as the list asks: the page's list is org-wide, so `{}`.
 */
export function prefetchCustomers(qc: QueryClient, { branchId, search }: PrefetchCtx): void {
  const f = customersSearch.entryValues(branchId, search);
  const from = isSource(f.from) ? f.from : null;
  void qc.prefetchQuery(getListCustomersQueryOptions(customersListParams({ q: f.q, member: f.members || undefined, from }, f.page, listPageSize(f))));
  if (cachedAuthz(qc).can(Cap.loyaltyRead)) void qc.prefetchQuery(getGetLoyaltySettingsQueryOptions({}));
}
