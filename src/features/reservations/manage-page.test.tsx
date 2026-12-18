/**
 * Moving a booking from the guest's manage link.
 *
 * The days on offer are the BRANCH's: from its own today through its horizon
 * (capped at 60), never the device's date and never a fixed 30 days (sweep
 * CUST-U19). And the slots are asked for with the page's own manage token, so
 * the booking's own tables and guests are left out of the count and a move
 * inside its current window is offered (sweep CUST-B9). Names are invented.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const booking = {
  id: "bk-1", branch_id: "b-1", branch_name: "Zamalek", can_modify: true, status: "confirmed",
  starts_at: "2027-03-02T18:00:00Z", ends_at: "2027-03-02T19:30:00Z", guest_name: "Sara", party_size: 4,
  manage_token: "tok-1", timezone: "Africa/Cairo",
};
let info: Record<string, unknown>;
const slotsAsked = vi.fn();
const infoAsked = vi.fn();
const update = vi.fn();
const invalidate = vi.fn();
/** The shop the hostname names (a shop's own host), or none (our generic host). */
let hostOrg: string | null = null;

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
  useUpdatePublicBooking: () => ({ mutateAsync: update, isPending: false }),
  useCancelPublicBooking: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/data/api/query", () => ({ queryClient: { invalidateQueries: (...a: unknown[]) => invalidate(...a) } }));
vi.mock("@/features/public-shell/use-brand", () => ({
  usePublicBrand: () => null,
  useHostOrg: () => ({ orgId: hostOrg, resolving: false }),
}));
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
  info = { org_id: "org-a", today: "2027-03-01", horizon_days: 14, blackout_dates: ["2027-03-03"], timezone: "Africa/Cairo", enabled: true };
  hostOrg = null;
  slotsAsked.mockReset();
  infoAsked.mockReset();
  update.mockReset();
  invalidate.mockReset();
});

const refused = (code?: string) =>
  new AxiosError("Refused", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 409,
    statusText: "Conflict",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { ...(code ? { code } : {}), error: "Conflict: server words" },
  });

async function moveToSecondDay() {
  render(<ManagePage token="tok-1" />);
  await userEvent.click(screen.getByRole("button", { name: "Change time" }));
  await userEvent.click(days()[1]);
  await userEvent.click(screen.getByRole("button", { name: /\d:\d\d\s*[ap]m/i }));
  await userEvent.click(screen.getByRole("button", { name: "Move booking" }));
}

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

describe("ManagePage › a move the server refuses (review F3)", () => {
  it("BOOKING_NOT_CHANGEABLE says so in its own words, leaves moving and reads the booking again", async () => {
    update.mockRejectedValueOnce(refused("BOOKING_NOT_CHANGEABLE"));
    await moveToSecondDay();
    expect(await screen.findByText("This booking can no longer be changed online. Please call the venue.")).toBeInTheDocument();
    expect(screen.queryByText(/just filled up/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Move booking" })).toBeNull();
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["public-booking", "tok-1"] }));
  });

  it("any other 409 is the slot filling up: pick another, still moving", async () => {
    update.mockRejectedValueOnce(refused());
    await moveToSecondDay();
    expect(await screen.findByText("That time just filled up — please pick another.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move booking" })).toBeInTheDocument();
  });
});

describe("ManagePage › whose booking this is (review F8, the CUST-U20 class)", () => {
  it("another shop's booking under this shop's host reads as not found", () => {
    hostOrg = "org-b";
    render(<ManagePage token="tok-1" />);
    expect(infoAsked).toHaveBeenLastCalledWith("b-1", true);
    expect(screen.getByText("We couldn’t find that booking")).toBeInTheDocument();
    expect(screen.queryByText("Zamalek")).toBeNull();
  });

  it("the shop's own booking on its host shows as before", () => {
    hostOrg = "org-a";
    render(<ManagePage token="tok-1" />);
    expect(screen.getByText("Zamalek")).toBeInTheDocument();
  });

  it("our generic host names no shop, so there is nothing to compare", () => {
    render(<ManagePage token="tok-1" />);
    expect(screen.getByText("Zamalek")).toBeInTheDocument();
  });
});
