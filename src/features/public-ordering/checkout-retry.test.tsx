/**
 * Placing an order when the network lets the customer down.
 *
 * The server dedupes an order by its Idempotency-Key: a key it has seen answers
 * with the order that key placed. So a retry of the SAME order must carry the
 * SAME key — a lost response (the order went through, the phone never heard)
 * followed by a second "Place order" must not book a second order — and a
 * CHANGED order must carry a new one, or the server answers with the old basket.
 *
 * The steps are stubbed (they have their own tests); the page's decisions are
 * what is under test. Phones and names here are invented.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDeviceToken, setDeviceToken } from "@/features/public-shell/guest";

import type { CartLine } from "./types";

const sendOrder = vi.fn();
const navigate = vi.fn();
const requestCode = vi.fn();
/** The page's own re-quote (`deliveryQuote`), when it has no fee to show. */
const requote = vi.fn();
/** The branch's quote: its fee in piastres, or none at all. */
let quote: { status: string; fee?: number } | undefined;

const branchRow = {
  id: "b-1", name: "Downtown", otp_required: true,
  in_mall_enabled: false, outside_enabled: false, umbrella_enabled: false, pickup_enabled: true,
  in_mall_open_now: false, outside_open_now: false, umbrella_open_now: false, pickup_open_now: true,
};

vi.mock("@/data/api/generated/api", () => ({
  usePublicBranches: () => ({ data: [branchRow], isLoading: false }),
  usePublicMenu: () => ({ data: { addons: [], discount: null } }),
  useDeliveryQuote: () => ({ data: quote }),
  getDeliveryQuoteQueryKey: (id: string) => [`/public/branches/${id}/delivery-quote`],
  deliveryQuote: (...a: unknown[]) => requote(...a),
  useGuestOrderHistory: () => ({ data: [] }),
  useGuestPastLocations: () => ({ data: [] }),
  // The page's own mutationFn runs, so the header it builds is what is sent.
  useCreateDeliveryOrder: ({ mutation }: { mutation: { mutationFn: (v: unknown) => Promise<unknown> } }) => ({
    mutateAsync: (v: unknown) => mutation.mutationFn(v),
    isPending: false,
  }),
  createDeliveryOrder: (data: unknown, opts: unknown) => sendOrder(data, opts),
  useOtpRequest: () => ({ mutateAsync: requestCode, isPending: false }),
  useOtpVerify: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useOrderNowReplaceIdentity: () => ({ mutateAsync: vi.fn() }),
  useOrderNowCombine: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/features/public-shell/use-brand", () => ({ usePublicBrand: () => null }));
vi.mock("@/features/public-shell/use-public-theme", () => ({
  usePublicTheme: { getState: () => ({ apply: vi.fn(), restoreGlobal: vi.fn() }) },
}));
vi.mock("./components/step-shell", () => ({
  StepShell: ({ step, children, onBack }: { step: string; children: React.ReactNode; onBack?: () => void }) => (
    <main data-step={step}>
      {onBack ? (
        <button type="button" onClick={onBack}>
          Step back
        </button>
      ) : null}
      {children}
    </main>
  ),
}));
vi.mock("./components/branch-step", () => ({ BranchStep: () => <div data-testid="branch-step" /> }));
vi.mock("./components/branch-selector", () => ({ BranchSelector: () => null }));
vi.mock("./components/channel-step", () => ({ ChannelStep: () => <div data-testid="channel-step" /> }));
vi.mock("./components/location-step", () => ({ LocationStep: () => <div data-testid="location-step" /> }));
vi.mock("./components/phone-step", () => ({
  PhoneStep: ({ onContinue }: { onContinue: (phone: string, token: string) => void }) => (
    <button type="button" onClick={() => onContinue("201000004567", "tok-1")}>
      Continue as guest
    </button>
  ),
}));
vi.mock("./components/item-customizer", () => ({ ItemCustomizer: () => null }));
vi.mock("./components/checkout-channel-sheet", () => ({ CheckoutChannelSheet: () => null }));
vi.mock("./components/order-history-drawer", () => ({ OrderHistoryDrawer: () => null }));
vi.mock("./components/cart-sheet", () => ({
  CartSheet: () => null,
  Totals: ({ deliveryFee }: { deliveryFee?: number | null }) => <p data-testid="fee">{String(deliveryFee)}</p>,
  CartPanel: ({ onCheckout }: { onCheckout: () => void }) => (
    <button type="button" onClick={onCheckout}>
      Checkout
    </button>
  ),
}));
const latte = { uid: "l-1", item: { id: "i-1" }, size_label: null, base_price: 5000, quantity: 1, addons: [], optionals: [], notes: null } as unknown as CartLine;
const cake = { ...latte, uid: "l-2", item: { id: "i-2" } } as unknown as CartLine;
/** A Turkish coffee: Sada dialled on its optional sugar, its coffee dose left as it opened. */
const turkish = {
  ...latte,
  uid: "l-3",
  item: { id: "i-3" },
  addons: [
    { addon_item_id: "sugar", quantity: 1, name: "Sugar", name_translations: {}, type: "extra", dose: { ticks: 0, decimals: 1, unit: "tsp", optional: true, asked: true } },
    { addon_item_id: "coffee", quantity: 1, name: "Coffee", name_translations: {}, type: "extra", dose: { ticks: 70, decimals: 1, unit: "g" } },
  ],
} as unknown as CartLine;
vi.mock("./components/menu-step", () => ({
  MenuStep: ({ onAdd, cartSlot }: { onAdd: (l: CartLine) => void; cartSlot: React.ReactNode }) => (
    <div data-testid="menu-step">
      <button type="button" onClick={() => onAdd(latte)}>
        Add latte
      </button>
      <button type="button" onClick={() => onAdd(cake)}>
        Add cake
      </button>
      <button type="button" onClick={() => onAdd(turkish)}>
        Add Turkish coffee
      </button>
      {cartSlot}
    </div>
  ),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PublicOrderingPage } = await import("./public-ordering-page");
const { saveCart } = await import("./utils");

/** The connection dropped: no response, so nobody knows whether it went through. */
const lost = () => new AxiosError("Network Error", "ERR_NETWORK");

const refused = (status: number, data: unknown) =>
  new AxiosError("Refused", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "Refused",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

const keyOf = (call: unknown[]) => (call[1] as { headers: Record<string, string> }).headers["Idempotency-Key"];

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PublicOrderingPage orgId="org-1" branch="b-1" channel="pickup" />
    </QueryClientProvider>,
  );

async function toCheckout(...adds: string[]) {
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Continue as guest" }));
  for (const add of adds) await userEvent.click(await screen.findByRole("button", { name: add }));
  await userEvent.click(screen.getByRole("button", { name: "Checkout" }));
  await userEvent.type(screen.getByLabelText(/Full name/), "Sara Ali");
}

const place = () => userEvent.click(screen.getByRole("button", { name: /Place order/i }));

beforeEach(() => {
  localStorage.clear();
  quote = { status: "ok", fee: 0 };
  requote.mockReset();
  navigate.mockReset();
  requestCode.mockReset().mockResolvedValue({});
  sendOrder.mockReset();
});

describe("placing an order again after a failure", () => {
  it("a retry after a lost response carries the SAME Idempotency-Key, so the server answers with the first order", async () => {
    sendOrder.mockRejectedValueOnce(lost()).mockResolvedValueOnce({ id: "order-1" });
    await toCheckout("Add latte");

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(await screen.findAllByText(/Couldn.t place your order|try again/i)).not.toHaveLength(0);

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(2));
    const [first, second] = sendOrder.mock.calls.map(keyOf);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second).toBe(first);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ params: { id: "order-1" } })));
  });

  it("a refusal does not change the key either: nothing was booked under it, so reusing it is harmless", async () => {
    sendOrder.mockRejectedValueOnce(refused(500, { error: "boom" })).mockResolvedValueOnce({ id: "order-1" });
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(2));
    expect(keyOf(sendOrder.mock.calls[1])).toBe(keyOf(sendOrder.mock.calls[0]));
  });

  it("a CHANGED basket is a new order and gets a new key (the old key would answer with the old basket)", async () => {
    sendOrder.mockRejectedValueOnce(lost()).mockResolvedValueOnce({ id: "order-2" });
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));

    // Back to the menu, add a cake, check out again.
    await userEvent.click(screen.getByRole("button", { name: "Step back" }));
    await userEvent.click(await screen.findByRole("button", { name: "Add cake" }));
    await userEvent.click(screen.getByRole("button", { name: "Checkout" }));
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(2));
    expect(keyOf(sendOrder.mock.calls[1])).not.toBe(keyOf(sendOrder.mock.calls[0]));
    expect((sendOrder.mock.calls[1][0] as { items: unknown[] }).items).toHaveLength(2);
  });
});

describe("a delivery fee that changed between the quote and the order (sweep CUST-U7)", () => {
  const feeChanged = (fee: number, quoted: number) =>
    refused(409, { code: "DELIVERY_FEE_CHANGED", error: "Conflict: The delivery fee changed", vars: { fee, quoted_fee: quoted } });
  const sent = (i: number) => sendOrder.mock.calls[i][0] as { quoted_fee?: number };

  it("sends the fee it shows; on the server's higher fee it shows that one and places again with the SAME key", async () => {
    quote = { status: "ok", fee: 1500 };
    sendOrder.mockRejectedValueOnce(feeChanged(2000, 1500)).mockResolvedValueOnce({ id: "order-1" });
    await toCheckout("Add latte");
    expect(screen.getByTestId("fee")).toHaveTextContent("1500");

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(sent(0).quoted_fee).toBe(1500);
    // The new fee, in the customer's words, and in the total.
    expect((await screen.findAllByText(/The delivery fee is now .*20\.00.*place your order again/)).length).toBeGreaterThan(0);
    expect(screen.getByTestId("fee")).toHaveTextContent("2000");
    expect(navigate).not.toHaveBeenCalled();

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(2));
    expect(sent(1).quoted_fee).toBe(2000);
    // Nothing was stored under the key, so the same order keeps it.
    expect(keyOf(sendOrder.mock.calls[1])).toBe(keyOf(sendOrder.mock.calls[0]));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ params: { id: "order-1" } })));
  });

  it("a free channel's 0 is a fee shown, and sent", async () => {
    sendOrder.mockResolvedValueOnce({ id: "order-1" });
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(sent(0).quoted_fee).toBe(0);
  });

  it("with no fee on screen it never places: it quotes again and shows the fee first (review F5)", async () => {
    // The quote failed (or routing was down): the total reads "—".
    quote = undefined;
    requote.mockResolvedValueOnce({ status: "ok", fee: 2500, tax_policy: null });
    sendOrder.mockResolvedValueOnce({ id: "order-1" });
    await toCheckout("Add latte");
    expect(screen.getByTestId("fee")).toHaveTextContent("null");

    await place();
    await waitFor(() => expect(requote).toHaveBeenCalledTimes(1));
    expect(requote.mock.calls[0][0]).toBe("b-1");
    expect(requote.mock.calls[0][1]).toMatchObject({ channel: "pickup" });
    // Shown, not placed: the customer sees the fee before anything is charged.
    expect(sendOrder).not.toHaveBeenCalled();
    expect(await screen.findByTestId("fee")).toHaveTextContent("2500");
    expect((await screen.findAllByText(/The delivery fee is .*25\.00.*place your order/)).length).toBeGreaterThan(0);

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(sent(0).quoted_fee).toBe(2500);
  });

  it("when the quote still cannot be had, Place order is refused with words, and nothing is sent", async () => {
    quote = undefined;
    requote.mockResolvedValueOnce({ status: "unavailable", fee: null, tax_policy: null }).mockRejectedValueOnce(new AxiosError("Network Error", "ERR_NETWORK"));
    await toCheckout("Add latte");
    await place();
    expect((await screen.findAllByText(/couldn.t get the delivery fee/i)).length).toBeGreaterThan(0);
    await place();
    await waitFor(() => expect(requote).toHaveBeenCalledTimes(2));
    expect((await screen.findAllByText(/couldn.t get the delivery fee/i)).length).toBeGreaterThan(0);
    expect(sendOrder).not.toHaveBeenCalled();
  });

  it("a fresh quote that is out of range says so, not 'check your connection' (review r2 N1)", async () => {
    quote = undefined;
    requote.mockResolvedValueOnce({ status: "out_of_range", fee: null, tax_policy: null });
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(requote).toHaveBeenCalledTimes(1));
    expect((await screen.findAllByText("This location is outside our delivery range.")).length).toBeGreaterThan(0);
    expect(screen.queryAllByText(/couldn.t get the delivery fee/i)).toHaveLength(0);
    expect(sendOrder).not.toHaveBeenCalled();
  });
});

describe("a device token the server no longer honours (WEB-4)", () => {
  it("is forgotten and a WhatsApp code is asked for, instead of the same refusal on every tap", async () => {
    setDeviceToken("201000004567", "tok-1");
    sendOrder.mockRejectedValueOnce(refused(401, { error: "Phone not verified on this device." }));
    await toCheckout("Add latte");

    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(requestCode).toHaveBeenCalledWith({ data: { phone: "201000004567" } }));
    expect(getDeviceToken("201000004567")).toBeNull();
    expect(await screen.findByText("Verify your phone")).toBeInTheDocument();
  });

  it("only the refused token is forgotten: a different one stored for the number stays", async () => {
    // This tab resolved the phone with tok-1; another tab has since stored a newer proof.
    setDeviceToken("201000004567", "tok-newer");
    sendOrder.mockRejectedValueOnce(refused(401, { error: "Phone not verified on this device." }));
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect((sendOrder.mock.calls[0][0] as { device_token: string }).device_token).toBe("tok-1");
    await waitFor(() => expect(requestCode).toHaveBeenCalled());
    expect(getDeviceToken("201000004567")).toBe("tok-newer");
  });

  it("a named 401 (a different number to prove) is not a dead token: it stays", async () => {
    setDeviceToken("201000004567", "tok-1");
    sendOrder.mockRejectedValueOnce(refused(401, { code: "CONTACT_VERIFICATION_REQUIRED", error: "Verify the phone number this order is going to." }));
    await toCheckout("Add latte");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(getDeviceToken("201000004567")).toBe("tok-1");
  });
});

describe("a dose on the order (amount_asked)", () => {
  const addonsSent = () => (sendOrder.mock.calls[0][0] as { items: { addons: unknown[] }[] }).items[0].addons;
  const SENT = [
    // Dialled, zero included: asked for, so an optional sugar's 0 is "Sada".
    { addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true },
    // Left as it opened: its start, and no marker.
    { addon_item_id: "coffee", quantity: 1, amount: 7 },
  ];

  it("a dose the customer dialled says so on the order; one left as it opened does not", async () => {
    sendOrder.mockResolvedValueOnce({ id: "order-3" });
    await toCheckout("Add Turkish coffee");
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(addonsSent()).toEqual(SENT);
  });

  it("a basket kept on this phone and restored keeps the marker", async () => {
    saveCart("org-1", "b-1", [turkish]);
    sendOrder.mockResolvedValueOnce({ id: "order-4" });
    await toCheckout();
    await place();
    await waitFor(() => expect(sendOrder).toHaveBeenCalledTimes(1));
    expect(addonsSent()).toEqual(SENT);
  });
});
