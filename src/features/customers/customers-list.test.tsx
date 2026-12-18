/**
 * One list, two capability families. With `customers.view` it reads
 * `/customers` (badge, source, spend); with only `loyalty.members.list` the
 * Members tab reads the loyalty endpoint and shows what it always showed.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer, LoyaltySettings, MemberView } from "@/data/api/generated/models";

const at = "2026-01-01T00:00:00Z";
const customers: Customer[] = [
  { id: "c-1", name: "Sara Ali", phone: "201000000001", is_member: true, points_balance: 120, visits_balance: 3, source: "loyalty", orders_count: 4, total_spent: 125050, last_order_at: "2026-09-10T10:00:00Z", created_at: at, updated_at: at },
  { id: "c-2", name: "Omar", phone: null, is_member: false, source: "pos", orders_count: 0, total_spent: 0, last_order_at: null, created_at: at, updated_at: at },
];
const memberRows = [
  { id: "c-1", name: "Sara Ali", phone: "201000000001", mode: "visits", balance: 3, can_redeem: false, points_to_next_reward: 2, enrolled_at: at },
] as unknown as MemberView[];

let held: string[] = [];
let platform = false;
let settings: Partial<LoyaltySettings> | undefined;
const useListCustomers = vi.fn();
const useListLoyaltyMembers = vi.fn();
const useGetLoyaltySettings = vi.fn();
const listCustomers = vi.fn();
const listLoyaltyMembers = vi.fn();
const exportFile = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  // Row hover warms the sheet (prefetchCustomer); a pending query is enough here.
  getGetCustomerQueryOptions: (...k: unknown[]) => ({ queryKey: k, queryFn: () => new Promise(() => {}) }),
  getGetLoyaltyMemberQueryOptions: (...k: unknown[]) => ({ queryKey: k, queryFn: () => new Promise(() => {}) }),
  getListCustomerAddressesQueryOptions: (...k: unknown[]) => ({ queryKey: k, queryFn: () => new Promise(() => {}) }),
  getListCustomerBookingsQueryOptions: (...k: unknown[]) => ({ queryKey: k, queryFn: () => new Promise(() => {}) }),
  useListCustomers: (...a: unknown[]) => useListCustomers(...a),
  useListLoyaltyMembers: (...a: unknown[]) => useListLoyaltyMembers(...a),
  useGetLoyaltySettings: (...a: unknown[]) => useGetLoyaltySettings(...a),
  listCustomers: (...a: unknown[]) => listCustomers(...a),
  listLoyaltyMembers: (...a: unknown[]) => listLoyaltyMembers(...a),
  getListCustomersQueryKey: (p: unknown) => ["/customers", p],
  getListLoyaltyMembersQueryKey: (p: unknown) => ["/loyalty/members", p],
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      platform
        ? real.authzFrom(null, { platform: true })
        : real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => undefined }));
vi.mock("@/lib/excel", async () => {
  const real = await vi.importActual<typeof import("@/lib/excel")>("@/lib/excel");
  return { ...real, exportFile: (...a: unknown[]) => exportFile(...a) };
});
vi.mock("./customer-detail-sheet", () => ({
  CustomerDetailSheet: ({ customerId }: { customerId: string | null }) => (customerId ? <div data-testid="person-sheet" data-id={customerId} /> : null),
}));
vi.mock("@/features/orders/order-detail-sheet", () => ({ OrderDetailSheet: () => null }));
vi.mock("@/features/loyalty/admin/members/google-object-dialog", () => ({ GoogleObjectDialog: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CustomersList } = await import("./customers-list");
const { setPageSize } = await import("@/lib/paging");
const { openExportPanel } = await import("@/test/export-panel");
const { pager, pagerText, stubSelectDom } = await import("@/test/pager");
stubSelectDom();

type Enabled = { query: { enabled: boolean } };
const lastParams = (fn: typeof useListCustomers) => fn.mock.calls[fn.mock.calls.length - 1][0] as Record<string, unknown>;
const lastEnabled = (fn: typeof useListCustomers) => (fn.mock.calls[fn.mock.calls.length - 1][1] as Enabled).query.enabled;

function mount(membersOnly = false) {
  let open: string | null = null;
  const view = () => (
    <QueryClientProvider client={new QueryClient()}>
      <CustomersList membersOnly={membersOnly} openId={open} onOpenIdChange={(id) => { open = id; r.rerender(view()); }} />
    </QueryClientProvider>
  );
  const r = render(view());
  return r;
}

const headers = () => screen.getAllByRole("columnheader").map((h) => h.textContent?.trim());

/**
 * The server's keyset page (review F6): with `after` (`<instant>,<id>` of the
 * last row received), the rows strictly past it in the list's order; without,
 * from the offset. `desc` is the members list's order (newest joined first).
 */
function keysetPage<R extends { id: string }>(
  list: R[],
  at: (r: R) => string,
  p: { limit: number; offset?: number; after?: string },
  desc = false,
): R[] {
  if (!p.after) return list.slice(p.offset ?? 0, (p.offset ?? 0) + p.limit);
  const [a, id] = [p.after.slice(0, p.after.lastIndexOf(",")), p.after.slice(p.after.lastIndexOf(",") + 1)];
  const past = (r: R) => {
    const c = Date.parse(at(r)) - Date.parse(a) || (r.id < id ? -1 : r.id > id ? 1 : 0);
    return desc ? c < 0 : c > 0;
  };
  return list.filter(past).slice(0, p.limit);
}

// The export button spins (and is disabled) until the walk and the file are done: wait for that, so its last state update lands inside the test.
// Press Download inside an awaited act: the table queues a page reset as a microtask when the button re-renders it,
// and that update has to land inside the act scope.
const exportVia = async () => {
  const panel = await openExportPanel();
  await act(async () => {
    fireEvent.click(within(panel).getByRole("button", { name: /^Download/ }));
  });
};
const exportSettled = () => waitFor(() => expect(screen.getByRole("button", { name: /Export/ })).toBeEnabled());

beforeEach(() => {
  platform = false;
  settings = undefined;
  useListCustomers.mockReset().mockImplementation(() => ({ data: customers, isLoading: false, isFetching: false, error: null, refetch: vi.fn() }));
  useListLoyaltyMembers.mockReset().mockImplementation(() => ({ data: { members: memberRows, total: 1 }, isLoading: false, isFetching: false, error: null, refetch: vi.fn() }));
  useGetLoyaltySettings.mockReset().mockImplementation(() => ({ data: settings }));
  listCustomers.mockReset();
  listLoyaltyMembers.mockReset();
  exportFile.mockReset().mockResolvedValue(undefined);
  setPageSize(25);
});

describe("CustomersList", () => {
  it("customers.view alone: everybody, member badge and source, no balance and no loyalty endpoint", () => {
    held = ["customers.view"];
    mount();
    expect(lastParams(useListCustomers)).toMatchObject({ member: undefined, source: undefined, offset: 0 });
    expect(lastEnabled(useListCustomers)).toBe(true);
    expect(lastEnabled(useListLoyaltyMembers)).toBe(false);
    expect(lastEnabled(useGetLoyaltySettings)).toBe(false);

    expect(headers()).toEqual(expect.arrayContaining(["Name", "Phone", "Came from", "Orders", "Total spent", "Last visit"]));
    expect(headers()).not.toContain("Balance");
    const rows = screen.getAllByTestId("customer-row");
    expect(within(rows[0]).getByText("Member")).toBeInTheDocument();
    expect(within(rows[1]).queryByText("Member")).not.toBeInTheDocument();
    expect(screen.getAllByText("+20 100 000 0001").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Loyalty sign-up").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Google Wallet object" })).not.toBeInTheDocument();
  });

  it("the balance column needs a readable, running program — and speaks its currency", () => {
    held = ["customers.view", "loyalty.read"];
    settings = { enabled: true, mode: "visits" };
    mount();
    expect(headers()).toContain("Balance");
    expect(screen.getAllByText(/^3 orders$/).length).toBeGreaterThan(0);
  });

  it("no balance column when the shop runs no program", () => {
    held = ["customers.view", "loyalty.read"];
    settings = { enabled: false, mode: "points" };
    mount();
    expect(headers()).not.toContain("Balance");
  });

  it("Members only is a server filter", async () => {
    held = ["customers.view"];
    mount();
    await userEvent.click(screen.getByRole("switch", { name: "Members only" }));
    expect(lastParams(useListCustomers)).toMatchObject({ member: true });
  });

  it("a row opens the one sheet by the person's id", async () => {
    held = ["customers.view"];
    mount();
    await userEvent.click(screen.getAllByTestId("customer-row")[0]);
    expect(screen.getByTestId("person-sheet")).toHaveAttribute("data-id", "c-1");
  });

  it("Members tab with only loyalty.members.list: the loyalty endpoint, its old columns, nothing about orders or spend", () => {
    held = ["loyalty.members.list"];
    mount(true);
    expect(lastEnabled(useListCustomers)).toBe(false);
    expect(lastEnabled(useListLoyaltyMembers)).toBe(true);
    expect(headers()).toEqual(expect.arrayContaining(["Name", "Phone", "Balance", "To next reward", "Joined"]));
    for (const h of ["Orders", "Total spent", "Last visit", "Came from"]) expect(headers()).not.toContain(h);
    expect(screen.queryByRole("switch", { name: "Members only" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Came from" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Export/ })).toBeInTheDocument();
  });

  it("Members tab with both families: the customers list, locked to members", () => {
    held = ["customers.view", "loyalty.members.list", "loyalty.read"];
    settings = { enabled: false, mode: "points" };
    mount(true);
    expect(lastParams(useListCustomers)).toMatchObject({ member: true });
    expect(lastEnabled(useListLoyaltyMembers)).toBe(false);
    // Locked: no switch to turn it off, no badge on every row, and the balance shows even if the program is paused.
    expect(screen.queryByRole("switch", { name: "Members only" })).not.toBeInTheDocument();
    expect(screen.queryByText("Member")).not.toBeInTheDocument();
    expect(headers()).toContain("Balance");
  });

  it("customers.view without loyalty.members.list gets no Members tab list", () => {
    held = ["customers.view"];
    const { container } = mount(true);
    expect(container).toBeEmptyDOMElement();
    expect(lastEnabled(useListCustomers)).toBe(false);
  });

  it("Google Wallet inspection is the platform's, and only on members", () => {
    platform = true;
    mount();
    expect(screen.getAllByRole("button", { name: "Google Wallet object" }).length).toBeGreaterThan(0);
    const omar = screen.getAllByTestId("customer-row")[1].closest("tr") as HTMLElement;
    expect(within(omar).queryByRole("button", { name: "Google Wallet object" })).not.toBeInTheDocument();
  });

  it("is paged by the server: one page asked for (and one row to know more follow), no Load more", async () => {
    held = ["customers.view"];
    setPageSize(10);
    // 11 rows back for a page of 10: a next page exists.
    const eleven = Array.from({ length: 11 }, (_, i) => ({ ...customers[1], id: `c-${i}`, name: `Person ${i}` }));
    useListCustomers.mockImplementation(() => ({ data: eleven, isLoading: false, isFetching: false, error: null, refetch: vi.fn() }));
    mount();
    expect(lastParams(useListCustomers)).toMatchObject({ limit: 11, offset: 0 });
    expect(screen.getAllByTestId("customer-row")).toHaveLength(10);
    expect(screen.queryByRole("button", { name: /load more/i })).not.toBeInTheDocument();
    // No total from this endpoint: the range has no "of".
    expect(pagerText()).toContain("1–10");
    expect(pagerText()).not.toContain(" of ");
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(lastParams(useListCustomers)).toMatchObject({ limit: 11, offset: 10 });
  });

  it("the export is every row matching the filters, never the page on screen (page 2 at 10 rows a page)", async () => {
    held = ["customers.view"];
    setPageSize(10);
    // The list's order is latest activity first; they were added in another order.
    const all = Array.from({ length: 37 }, (_, i) => ({
      ...customers[1], id: `c-${i}`, name: `Person ${i}`,
      last_order_at: new Date(Date.UTC(2026, 8, 30, 12) - i * 60_000).toISOString(),
      created_at: new Date(Date.UTC(2026, 0, 1) + ((i * 7) % 37) * 86_400_000).toISOString(),
    }));
    const byCreated = [...all].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    // The screen's page: 10 rows (and one more, to know a next page exists).
    useListCustomers.mockImplementation((p: { limit: number; offset: number }) => ({
      data: all.slice(p.offset, p.offset + p.limit), isLoading: false, isFetching: false, error: null, refetch: vi.fn(),
    }));
    // The export's own reads, as the server answers them: oldest first under `sort=created`.
    listCustomers.mockImplementation(async (p: { limit: number; offset: number; sort?: string; after?: string }) =>
      p.sort === "created" ? keysetPage(byCreated, (c) => c.created_at, p) : all.slice(p.offset, p.offset + p.limit),
    );
    mount();
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(pagerText()).toContain("11–20");
    expect(screen.getAllByTestId("customer-row")).toHaveLength(10);

    await exportVia();
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    await exportSettled();
    const config = exportFile.mock.calls[0][0] as { sheets: { rows: { name: string }[] }[] };
    // All 37, from the top, in the list's order: not the 10 on screen.
    expect(config.sheets[0].rows.map((r) => r.name)).toEqual(all.map((c) => c.name));
    // Read 500 at a time from offset 0 under the same filters, marked as an export; never the reader's page size.
    expect(listCustomers.mock.calls[0][0]).toMatchObject({ limit: 500, offset: 0, member: undefined, source: undefined, sort: "created" });
    expect(listCustomers.mock.calls[0][0]).not.toHaveProperty("after");
    // Then after the last row received, by its place in that order (review F6).
    const last = byCreated[36];
    expect(listCustomers.mock.calls[1][0]).toMatchObject({ sort: "created", after: `${last.created_at},${last.id}` });
    expect(listCustomers.mock.calls[0][1]).toMatchObject({ headers: { "X-Madar-Export": "1" } });
    // No dialog: this endpoint gives no count up front.
    expect(screen.queryByText("Export anyway")).not.toBeInTheDocument();
  });

  it("a customer who orders while the export walks appears in the file once (sweep WEB-U14)", async () => {
    held = ["customers.view"];
    // 600 customers: two pages of 500. Added in this order, and last active in it too.
    let people: Customer[] = Array.from({ length: 600 }, (_, i) => ({
      ...customers[1], id: `p-${String(i).padStart(3, "0")}`, name: `Person ${i}`,
      created_at: new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString(),
      last_order_at: new Date(Date.UTC(2026, 8, 30, 12) - i * 60_000).toISOString(),
    }));
    const { byLatestActivity } = await import("./util");
    // The server: `recent` (the default) is latest activity first, `created` oldest first.
    listCustomers.mockImplementation(async (p: { limit: number; offset: number; sort?: string; after?: string }) => {
      const page = p.sort === "created"
        ? keysetPage([...people].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)), (c) => c.created_at, p)
        : [...people].sort(byLatestActivity).slice(p.offset, p.offset + p.limit);
      // While the first page is on its way, Person 550 orders: now the latest active.
      if (p.offset === 0) people = people.map((c) => (c.id === "p-550" ? { ...c, last_order_at: "2026-12-12T09:00:00Z" } : c));
      return page;
    });
    mount();
    await exportVia();
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    await exportSettled();
    const names = (exportFile.mock.calls[0][0] as { sheets: { rows: { name: string }[] }[] }).sheets[0].rows.map((r) => r.name);
    expect(names).toHaveLength(600);
    expect(new Set(names).size).toBe(600);
    // The file reads in the list's order: the customer who just ordered first.
    expect(names[0]).toBe("Person 550");
    expect(names.slice(1, 4)).toEqual(["Person 0", "Person 1", "Person 2"]);
  });

  it("a customer merged away mid-walk pushes nobody out of the file (review F6)", async () => {
    held = ["customers.view"];
    let people: Customer[] = Array.from({ length: 600 }, (_, i) => ({
      ...customers[1], id: `p-${String(i).padStart(3, "0")}`, name: `Person ${i}`,
      created_at: new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString(),
      last_order_at: new Date(Date.UTC(2026, 8, 30, 12) - i * 60_000).toISOString(),
    }));
    listCustomers.mockImplementation(async (p: { limit: number; offset: number; after?: string }) => {
      const page = keysetPage([...people].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)), (c) => c.created_at, p);
      // While the first page is on its way, Person 100 (already read) is merged into another customer.
      if (!p.after && (p.offset ?? 0) === 0) people = people.filter((c) => c.id !== "p-100");
      return page;
    });
    mount();
    await exportVia();
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    await exportSettled();
    const names = (exportFile.mock.calls[0][0] as { sheets: { rows: { name: string }[] }[] }).sheets[0].rows.map((r) => r.name);
    // An offset walk skipped Person 500, the row at the page boundary.
    expect(names).toContain("Person 500");
    expect(names).toHaveLength(600);
  });

  it("the members export walks newest joined first by its keyset, so a member leaving mid-walk pushes nobody out (review F6)", async () => {
    held = ["loyalty.members.list"];
    // Newest joined first, two with the same instant (one transaction), ties by id descending.
    let all = Array.from({ length: 600 }, (_, i) => ({
      ...memberRows[0], id: `m-${String(i).padStart(3, "0")}`, name: `Member ${i}`,
      enrolled_at: new Date(Date.UTC(2026, 8, 30) - Math.floor(i / 2) * 60_000).toISOString(),
    })).sort((a, b) => Date.parse(b.enrolled_at) - Date.parse(a.enrolled_at) || (a.id < b.id ? 1 : -1));
    listLoyaltyMembers.mockImplementation(async (p: { limit: number; offset: number; after?: string }) => {
      const members = keysetPage(all, (m) => m.enrolled_at, p, true);
      const total = all.length;
      // While the first page is on its way, a member already read leaves the programme.
      if (!p.after && (p.offset ?? 0) === 0) all = all.filter((m) => m.id !== all[100].id);
      return { members, total };
    });
    const first = all;
    mount(true);
    await exportVia();
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    await exportSettled();
    const names = (exportFile.mock.calls[0][0] as { sheets: { rows: { name: string }[] }[] }).sheets[0].rows.map((r) => r.name);
    expect(names).toEqual(first.map((m) => m.name));
    const last = first[499];
    expect(listLoyaltyMembers.mock.calls[1][0]).toMatchObject({ after: `${last.enrolled_at},${last.id}` });
  });
});
