/**
 * The Bookings page's Settings button opens the booking rules, which the server
 * guards like the branch's delivery settings (sweep CUST-B8): it shows only to
 * whoever holds `bookings.edit` AND `delivery.settings.edit`. A teller still
 * books tables here, but never sees a button whose save would be refused.
 */
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let held: string[] = [];
vi.mock("@/data/authz/use-authz", () => ({ useAuthz: () => ({ can: (c: string) => held.includes(c) }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({}) }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b-1" }) }));
vi.mock("@/data/scope/use-list-filters", () => ({
  useListFilters: () => ({ values: { date: "", view: "list", filter: "active" }, set: vi.fn(), reset: vi.fn(), isFiltered: () => false }),
}));
vi.mock("@/data/api/generated/api", () => ({
  useGetBookingSettings: () => ({ data: { enabled: true } }),
  useListFloorTables: () => ({ data: [] }),
  useListBookings: () => ({ data: [], isLoading: false, isSuccess: true }),
  listBookings: vi.fn(),
  cancelBooking: vi.fn(),
  completeBooking: vi.fn(),
  noShowBooking: vi.fn(),
  seatBooking: vi.fn(),
}));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ actions }: { actions?: ReactNode }) => <header>{actions}</header>,
}));
vi.mock("@/components/app/data-table", () => ({ DataTable: () => null }));
vi.mock("@/components/app/export-button", () => ({ ExportButton: () => null }));
vi.mock("@/components/app/stat-card", () => ({ StatCard: () => null }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => null }));
vi.mock("@/features/customers/use-customer-sheet", () => ({ useCustomerSheet: () => ({ canOpen: false, open: vi.fn() }) }));
vi.mock("./booking-dialog", () => ({ BookingDialog: () => null }));
vi.mock("./settings-dialog", () => ({ BookingSettingsDialog: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { BookingsPage } = await import("./bookings-page");

beforeEach(() => {
  held = [];
});

describe("BookingsPage › Settings", () => {
  it("is not offered to a teller, who still takes bookings", () => {
    held = ["bookings.read", "bookings.edit"];
    render(<BookingsPage />);
    expect(screen.getByRole("button", { name: "New booking" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
  });

  it("is not offered with the delivery settings alone", () => {
    held = ["bookings.read", "delivery.settings.edit"];
    render(<BookingsPage />);
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
  });

  it("is offered to a manager, who holds both", () => {
    held = ["bookings.read", "bookings.edit", "delivery.settings.edit"];
    render(<BookingsPage />);
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy();
  });
});
