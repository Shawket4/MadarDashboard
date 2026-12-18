/**
 * A customer's bookings on the 360 sheet: when, how many, where, how it ended.
 * A row opens the booking on the Bookings page only for someone who may read
 * bookings. Names and numbers here are invented.
 */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BookingView } from "@/data/api/generated/models";

const booking = (over: Partial<BookingView>): BookingView =>
  ({
    id: "bk-1", branch_id: "b-1", customer_id: "c-1", guest_name: "Sara Ali", guest_phone: "201000000001",
    party_size: 4, status: "confirmed", starts_at: "2026-03-05T18:00:00Z", ends_at: "2026-03-05T20:00:00Z",
    held_from: "2026-03-05T17:45:00Z", created_at: "2026-03-01T10:00:00Z", updated_at: "2026-03-01T10:00:00Z",
    locale: "en", needs_table: false, phone_verified: true, source: "public", table_ids: [], table_labels: [],
    ...over,
  }) as BookingView;

let held: string[] = [];
const useListCustomerBookings = vi.fn();
const navigate = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  useListCustomerBookings: (...a: unknown[]) => useListCustomerBookings(...a),
  useListBranches: () => ({ data: [{ id: "b-1", name: "Downtown" }, { id: "b-2", name: "Marina" }] }),
  getListCustomerBookingsQueryKey: (id: string, p: unknown) => [`/customers/${id}/bookings`, p],
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { BookingsSection } = await import("./bookings-section");
const { serviceDateOf } = await import("@/features/bookings/util");
const { setPageSize } = await import("@/lib/paging");

const answer = (data: BookingView[] | undefined, over: Record<string, unknown> = {}) =>
  useListCustomerBookings.mockImplementation(() => ({ data, isLoading: false, isError: false, isFetching: false, error: null, refetch: vi.fn(), ...over }));

beforeEach(() => {
  held = ["customers.view"];
  navigate.mockReset();
  useListCustomerBookings.mockReset();
});

describe("BookingsSection", () => {
  it("lists each booking with its party, branch and status, in the order the server gave", () => {
    answer([booking({}), booking({ id: "bk-2", branch_id: "b-2", party_size: 2, status: "no_show" })]);
    render(<BookingsSection customerId="c-1" />);
    expect(useListCustomerBookings.mock.calls[0][0]).toBe("c-1");
    // One page at the device's rows per page, and one row to know whether more follow.
    expect(useListCustomerBookings.mock.calls[0][1]).toEqual({ limit: 26, offset: 0 });
    const rows = screen.getAllByTestId("customer-booking");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText(/Party of 4/)).toBeInTheDocument();
    expect(within(rows[0]).getByText("Downtown")).toBeInTheDocument();
    expect(within(rows[0]).getByText("Confirmed")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Marina")).toBeInTheDocument();
    expect(within(rows[1]).getByText("No-show")).toBeInTheDocument();
  });

  it("nothing booked: says so", () => {
    answer([]);
    render(<BookingsSection customerId="c-1" />);
    expect(screen.getByText(/No bookings\./)).toBeInTheDocument();
  });

  it("without bookings.read a row is plain: nothing to click, nowhere to go", () => {
    answer([booking({})]);
    render(<BookingsSection customerId="c-1" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("with bookings.read the date opens that booking: its branch, its day, its id", async () => {
    held = ["customers.view", "bookings.read"];
    const b = booking({ branch_id: "b-2" });
    answer([b]);
    render(<BookingsSection customerId="c-1" />);
    await userEvent.click(within(screen.getByTestId("customer-booking")).getByRole("button"));
    expect(navigate).toHaveBeenCalledTimes(1);
    const arg = navigate.mock.calls[0][0] as { to: string; search: (p: Record<string, unknown>) => Record<string, unknown> };
    expect(arg.to).toBe("/bookings");
    expect(arg.search({ preset: "7d" })).toEqual({ preset: "7d", branchId: "b-2", date: serviceDateOf(b.starts_at), booking: "bk-1" });
  });

  it("more than a page: the shared pager asks the server for the next one (no Show more)", async () => {
    setPageSize(10);
    // 11 rows back for a page of 10: a next page exists.
    answer(Array.from({ length: 11 }, (_, i) => booking({ id: `bk-${i}` })));
    render(<BookingsSection customerId="c-1" />);
    expect(useListCustomerBookings.mock.calls[0][1]).toEqual({ limit: 11, offset: 0 });
    expect(screen.getAllByTestId("customer-booking")).toHaveLength(10);
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
    const pager = screen.getByRole("navigation", { name: "Pagination" });
    await userEvent.click(within(pager).getByRole("button", { name: "Next" }));
    expect(useListCustomerBookings.mock.calls.at(-1)?.[1]).toEqual({ limit: 11, offset: 10 });
    act(() => setPageSize(25));
  });

  it("200 a page: the endpoint answers 200 at most, so a full page offers the next, and an empty one steps back", async () => {
    setPageSize(200);
    // The 201st row cannot be asked for: exactly 200 back means more may follow.
    useListCustomerBookings.mockImplementation((_id: string, p: { offset: number }) => ({
      data: p.offset === 0 ? Array.from({ length: 200 }, (_, i) => booking({ id: `bk-${i}` })) : [],
      isLoading: false, isError: false, isSuccess: true, isPlaceholderData: false, isFetching: false, error: null, refetch: vi.fn(),
    }));
    render(<BookingsSection customerId="c-1" />);
    expect(useListCustomerBookings.mock.calls[0][1]).toEqual({ limit: 200, offset: 0 });
    expect(screen.getAllByTestId("customer-booking")).toHaveLength(200);
    const pager = screen.getByRole("navigation", { name: "Pagination" });
    await userEvent.click(within(pager).getByRole("button", { name: "Next" }));
    // Page 2 was asked for, came back empty (the list ended at 200), and the section is back on page 1.
    expect(useListCustomerBookings.mock.calls.some((c) => (c[1] as { offset: number }).offset === 200)).toBe(true);
    expect(useListCustomerBookings.mock.calls.at(-1)?.[1]).toEqual({ limit: 200, offset: 0 });
    expect(screen.getAllByTestId("customer-booking")).toHaveLength(200);
    act(() => setPageSize(25));
  });

  it("a short list carries no pager", () => {
    answer([booking({})]);
    render(<BookingsSection customerId="c-1" />);
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("a failed read says why and offers a retry", () => {
    answer(undefined, { isError: true, error: new Error("boom") });
    render(<BookingsSection customerId="c-1" />);
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
