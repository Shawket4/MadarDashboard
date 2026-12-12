/**
 * Moving a booking from the guest's manage link.
 *
 * The days on offer are the BRANCH's: from its own today through its horizon
 * (capped at 60), never the device's date and never a fixed 30 days (sweep
 * CUST-U19). And the slots are asked for with the page's own manage token, so
 * the booking's own tables and guests are left out of the count and a move
 * inside its current window is offered (sweep CUST-B9). Names are invented.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const booking = {
  id: "bk-1", branch_id: "b-1", branch_name: "Zamalek", can_modify: true, status: "confirmed",
  starts_at: "2027-03-02T18:00:00Z", ends_at: "2027-03-02T19:30:00Z", guest_name: "Sara", party_size: 4,
  manage_token: "tok-1", timezone: "Africa/Cairo",
};
let info: Record<string, unknown>;
const slotsAsked = vi.fn();
const infoAsked = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  getGetPublicBookingQueryKey: (t: string) => ["public-booking", t],
  useGetPublicBooking: () => ({ data: booking, isLoading: false }),
  useBookingInfo: (id: string, opts: { query?: { enabled?: boolean } }) => {
    infoAsked(id, opts?.query?.enabled);
    return opts?.query?.enabled ? { data: info, isLoading: false } : { data: undefined, isLoading: false };
  },
  useBookingSlots: (id: string, params: unknown, opts: { query?: { enabled?: boolean } }) => {
    if (opts?.query?.enabled) slotsAsked(id, params);
    return { data: { slots: [{ starts_at: "2027-03-02T18:30:00Z", available: true }] }, isLoading: false };
  },
  useUpdatePublicBooking: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCancelPublicBooking: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/data/api/query", () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock("@/features/public-shell/use-brand", () => ({ usePublicBrand: () => null }));
vi.mock("@/features/public-shell/use-public-theme", () => ({
  usePublicTheme: { getState: () => ({ apply: vi.fn(), restoreGlobal: vi.fn() }) },
}));
vi.mock("@/features/public-shell/storefront-shell", () => ({
  StorefrontShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ManagePage } = await import("./manage-page");

const days = () => screen.getAllByRole("button").filter((b) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\d/.test(b.textContent ?? ""));

beforeEach(() => {
  // The branch's today is months from the device's: only the branch's may count.
  info = { today: "2027-03-01", horizon_days: 14, blackout_dates: ["2027-03-03"], timezone: "Africa/Cairo", enabled: true };
  slotsAsked.mockReset();
  infoAsked.mockReset();
});

describe("ManagePage › Change time", () => {
  it("offers the branch's days: its today through its horizon, a blackout day not pickable (CUST-U19)", async () => {
    render(<ManagePage token="tok-1" />);
    await userEvent.click(screen.getByRole("button", { name: "Change time" }));
    expect(infoAsked).toHaveBeenLastCalledWith("b-1", true);
    const offered = days();
    expect(offered).toHaveLength(15);
    expect(offered[0].textContent).toBe("Mon1 Mar");
    expect(offered.at(-1)!.textContent).toBe("Mon15 Mar");
    expect(offered[2]).toBeDisabled();
  });

  it("caps a long horizon at 60 days, as the reserve page does", async () => {
    info = { ...info, horizon_days: 180 };
    render(<ManagePage token="tok-1" />);
    await userEvent.click(screen.getByRole("button", { name: "Change time" }));
    expect(days()).toHaveLength(61);
  });

  it("asks for the slots with the page's own manage token (CUST-B9)", async () => {
    render(<ManagePage token="tok-1" />);
    await userEvent.click(screen.getByRole("button", { name: "Change time" }));
    await userEvent.click(days()[1]);
    expect(slotsAsked).toHaveBeenLastCalledWith("b-1", { date: "2027-03-02", party_size: 4, manage_token: "tok-1" });
  });
});
