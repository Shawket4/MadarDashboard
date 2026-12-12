/**
 * Booking with a phone this device proved before — when the server no longer
 * honours that proof (its 90 days ran out, or the secret behind it changed).
 *
 * The device token skips the WhatsApp code. If a refused token were kept, every
 * "Confirm booking" would send it again and be refused again, for ever: the
 * customer could never book from this phone. Phones and names are invented.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDeviceToken, setDeviceToken } from "@/features/public-shell/guest";

const create = vi.fn();
const requestCode = vi.fn();

const baseInfo = {
  enabled: true, today: "2026-12-12", min_party: 1, max_party: 8, horizon_days: 30, blackout_dates: [],
  require_otp: true, branch_name: "Zamalek", org_id: "o-1", org_name: "Test Cafe", timezone: "Africa/Cairo",
};
let info: Record<string, unknown> = baseInfo;

vi.mock("@/data/api/generated/api", () => ({
  useBookingBranches: () => ({ data: [], isLoading: false }),
  useBookingInfo: () => ({ data: info, isLoading: false, isError: false }),
  useBookingSlots: () => ({
    data: { slots: [{ starts_at: "2026-12-12T18:00:00Z", available: true }] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  // The page's own mutationFn runs, so the header it builds is what is sent.
  useCreatePublicBooking: ({ mutation }: { mutation: { mutationFn: (v: unknown) => Promise<unknown> } }) => ({
    mutateAsync: (v: unknown) => mutation.mutationFn(v),
    isPending: false,
  }),
  createPublicBooking: (data: unknown, opts: unknown) => create(data, opts),
  useOtpRequest: () => ({ mutateAsync: requestCode, isPending: false }),
  useOtpVerify: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/public-shell/use-brand", () => ({ usePublicBrand: () => null }));
vi.mock("@/features/public-shell/use-public-theme", () => ({
  usePublicTheme: { getState: () => ({ apply: vi.fn(), restoreGlobal: vi.fn() }) },
}));
vi.mock("@/features/public-shell/storefront-shell", () => ({
  StorefrontShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ReservePage } = await import("./reserve-page");

const PHONE = "201000004567";

const refused = (status: number, error: string) =>
  new AxiosError("Refused", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "Refused",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { error },
  });

async function toConfirm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReservePage orgId="o-1" branchId="b-1" />
    </QueryClientProvider>,
  );
  await userEvent.click(screen.getAllByRole("button", { pressed: false })[0]);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await userEvent.type(screen.getByPlaceholderText("Who is the table for?"), "Sara");
  await userEvent.type(screen.getByRole("textbox", { name: "Your WhatsApp number" }), "01000004567");
}

const confirm = () => userEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

beforeEach(() => {
  localStorage.clear();
  info = baseInfo;
  create.mockReset();
  requestCode.mockReset().mockResolvedValue({});
});

describe("a stored device token the server refuses", () => {
  it("is forgotten, and the next Confirm asks for a WhatsApp code instead of sending it again", async () => {
    setDeviceToken(PHONE, "tok-expired");
    create.mockRejectedValueOnce(refused(403, "Please verify your phone number first"));
    await toConfirm();

    await confirm();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0].device_token).toBe("tok-expired");
    await waitFor(() => expect(getDeviceToken(PHONE)).toBeNull());

    await confirm();
    await waitFor(() => expect(requestCode).toHaveBeenCalledWith({ data: { phone: PHONE } }));
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("a refusal that is not about the phone keeps the token", async () => {
    setDeviceToken(PHONE, "tok-good");
    create.mockRejectedValueOnce(refused(400, "Bookings open up to 30 days ahead"));
    await toConfirm();
    await confirm();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(getDeviceToken(PHONE)).toBe("tok-good");
  });
});

describe("booking again after a lost answer (sweep WEB-U1)", () => {
  /** The connection dropped: nobody knows whether the booking landed. */
  const lost = () => new AxiosError("Network Error", "ERR_NETWORK");
  const keyOf = (call: unknown[]) => (call[1] as { headers: Record<string, string> }).headers["Idempotency-Key"];
  const booked = {
    id: "bk-1", branch_id: "b-1", branch_name: "Zamalek", can_modify: true, status: "confirmed", guest_name: "Sara",
    starts_at: "2026-12-12T18:00:00Z", ends_at: "2026-12-12T19:30:00Z", party_size: 2, manage_token: "m-1", timezone: "Africa/Cairo",
  };

  it("the retry carries the SAME Idempotency-Key, so the server answers with the booking that landed", async () => {
    setDeviceToken(PHONE, "tok-good");
    // The second answer is the server's replay (200): a success like 201.
    create.mockRejectedValueOnce(lost()).mockResolvedValueOnce(booked);
    await toConfirm();
    await confirm();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    await confirm();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    const [first, second] = create.mock.calls.map(keyOf);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second).toBe(first);
    expect(await screen.findByText(/You’re booked, Sara!/)).toBeInTheDocument();
  });

  it("a corrected name is still the same booking; another party size is a new one", async () => {
    const { bookingActOf } = await import("./util");
    const { attemptKeys } = await import("@/lib/attempt-key");
    const keys = attemptKeys();
    const one = { branch_id: "b-1", starts_at: "2026-12-12T18:00:00Z", party_size: 2, phone: PHONE, guest_name: "Sara", device_token: "t-1" };
    const key = keys.keyFor(bookingActOf(one));
    expect(keys.keyFor(bookingActOf({ ...one, guest_name: "Sarah", device_token: "t-2", notes: "window" }))).toBe(key);
    expect(keys.keyFor(bookingActOf({ ...one, party_size: 3 }))).not.toBe(key);
    expect(keys.keyFor(bookingActOf({ ...one, starts_at: "2026-12-12T18:30:00Z" }))).not.toBe(key);
  });
});

describe("a branch of another shop under this shop's address (sweep CUST-U20)", () => {
  it("reads as not found, never as this shop's booking page", () => {
    info = { ...baseInfo, org_id: "o-2", org_name: "Other Shop", branch_name: "Their branch" };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ReservePage orgId="o-1" branchId="b-of-o-2" />
      </QueryClientProvider>,
    );
    expect(screen.getByText("Online booking isn’t available yet")).toBeInTheDocument();
    expect(screen.queryByText(/Their branch|Other Shop|Test Cafe/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("its own branch books as before", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ReservePage orgId="o-1" branchId="b-1" />
      </QueryClientProvider>,
    );
    expect(screen.getByText("Book a table at Zamalek")).toBeInTheDocument();
  });
});
