/**
 * The table page's three jobs: show the meal, send a round, and never ask a
 * question the code on the table already answered.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "@/components/ui/toast";

const publicTable = vi.fn();
const publicTableMenu = vi.fn();
const tableOrder = vi.fn();
const tableCartQuote = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  usePublicTable: (id: string, opts?: unknown) => publicTable(id, opts),
  usePublicTableMenu: (id: string, opts?: unknown) => publicTableMenu(id, opts),
  usePublicTableOrder: () => tableOrder(),
  usePublicOrgBrand: () => ({ data: undefined, isPending: false }),
  usePublicMenu: () => ({ data: undefined, isLoading: false, isError: false }),
  publicTableCartQuote: (...args: unknown[]) => tableCartQuote(...args),
  publicBranchCartQuote: vi.fn(),
}));

// jsdom has no IntersectionObserver; the menu's category scrollspy wants one.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

// The real i18n instance — see the note in `qr/table-codes.test.tsx`. Without
// it `t` hands back a key's inline default with its placeholders unsubstituted,
// which looks exactly like a missing translation and passes anyway.
await import("@/i18n");
const { TableOrderingPage } = await import("./table-ordering-page");

function wrap(node: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{node}</QueryClientProvider>);
}

const TABLE = {
  table_id: "t-7",
  branch_id: "b-1",
  org_id: "o-1",
  label: "7",
  branch_name: "Zamalek",
  accepting: true,
  bill: null as unknown,
};

const MENU = { categories: [], items: [], addons: [] };

beforeEach(() => {
  publicTableMenu.mockReturnValue({ data: MENU, isLoading: false, isError: false });
  tableOrder.mockReturnValue({ mutate: vi.fn(), isPending: false, isError: false });
  // No quote by default: the basket prices itself from the estimate.
  tableCartQuote.mockReset();
  tableCartQuote.mockRejectedValue(new Error("no quote in this test"));
  publicTable.mockReturnValue({
    data: TABLE,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  });
});

describe("TableOrderingPage", () => {
  it("names the table the customer is sitting at, and its branch", () => {
    wrap(<TableOrderingPage tableId="t-7" />);
    expect(screen.getByText("Table 7")).toBeInTheDocument();
    expect(screen.getByText("Zamalek")).toBeInTheDocument();
  });

  it("shows the meal in progress, not an empty basket", () => {
    publicTable.mockReturnValue({
      data: {
        ...TABLE,
        bill: {
          ticket_id: "tk-1",
          opened_at: new Date(Date.now() - 42 * 60_000).toISOString(),
          ready: false,
          subtotal: 7500,
          total: 8550,
          rounds: [
            {
              number: 1,
              fired_at: new Date().toISOString(),
              items: [
                { name: "Burger", quantity: 2, line_total: 5000, voided: false },
              ],
            },
            {
              number: 2,
              fired_at: new Date().toISOString(),
              items: [
                { name: "Lemonade", quantity: 1, line_total: 2500, voided: false },
              ],
            },
          ],
        },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    });
    wrap(<TableOrderingPage tableId="t-7" />);

    expect(screen.getByText("Your bill so far")).toBeInTheDocument();
    expect(screen.getByText("Round 1")).toBeInTheDocument();
    expect(screen.getByText("Round 2")).toBeInTheDocument();
    expect(screen.getByText("Burger")).toBeInTheDocument();
    // How long they have been sitting, counting up from the server's moment.
    expect(screen.getByText("42 min")).toBeInTheDocument();
    // The SERVER's total — 85.50, not the 75.00 the lines add up to.
    expect(screen.getByText(/85\.5/)).toBeInTheDocument();
    // And it says where the money is paid, because this page does not take it.
    expect(screen.getByText(/Pay at the counter/)).toBeInTheDocument();
  });

  it("says the kitchen is closed instead of taking an order it cannot send", () => {
    publicTable.mockReturnValue({
      data: { ...TABLE, accepting: false },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    });
    wrap(<TableOrderingPage tableId="t-7" />);
    expect(screen.getByText("The kitchen is closed right now")).toBeInTheDocument();
  });

  it("a code for a table that is gone says so, without guessing why", () => {
    publicTable.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch: vi.fn(),
    });
    wrap(<TableOrderingPage tableId="t-7" />);
    expect(screen.getByText("We can't find that table")).toBeInTheDocument();
  });

  it("one failed poll keeps the table on screen: TanStack keeps the data and sets isError (WEB-5)", () => {
    publicTable.mockReturnValue({ data: TABLE, isPending: false, isError: true, refetch: vi.fn() });
    wrap(<TableOrderingPage tableId="t-7" />);
    expect(screen.queryByText("We can't find that table")).toBeNull();
    expect(screen.getByText("Table 7")).toBeInTheDocument();
  });

  it("asks for no branch, no channel, no phone and no address", () => {
    wrap(<TableOrderingPage tableId="t-7" />);
    // The four questions the code on the table already answered. Each was a
    // step in the delivery flow, and none of them belongs in front of someone
    // who is sitting in the shop.
    for (const asked of [/choose a branch/i, /phone number/i, /address/i, /how would you like/i]) {
      expect(screen.queryByText(asked)).toBeNull();
    }
    // And nothing on the page talks about delivery.
    expect(screen.queryByText(/for delivery/i)).toBeNull();
  });

  it("polls the bill, so a round somebody else sent turns up", () => {
    wrap(<TableOrderingPage tableId="t-7" />);
    const [, opts] = publicTable.mock.calls[0] as [string, { query: { refetchInterval: number } }];
    expect(opts.query.refetchInterval).toBeGreaterThan(0);
  });

  it("reads the DINE-IN menu, never a delivery channel's", () => {
    wrap(<TableOrderingPage tableId="t-7" />);
    expect(publicTableMenu).toHaveBeenCalledWith("t-7", expect.anything());
  });
});

/* ── Combos and deals (T3: a combo sent without picks could never go through) ── */

const choice = (id: string, name: string, sizes?: { label: string; extra: number }[]) => ({
  menu_item_id: id,
  name,
  name_translations: { ar: `${name} (ar)` },
  image_url: null,
  base_price: 9000,
  included_size_label: sizes?.[0]?.label ?? "one_size",
  sizes: (sizes ?? [{ label: "one_size", extra: 0 }]).map((s) => ({ ...s, price: 9000 + s.extra })),
  surcharge: 0,
});

const COFFEE_COMBO = {
  id: "combo-1",
  kind: "combo",
  name: "Coffee & Soft Serve",
  name_translations: {},
  description: null,
  category_id: "cat-1",
  price: 20000,
  sizes: [],
  optionals: [],
  modifier_groups: [],
  allowed_addon_ids: [],
  combo: {
    is_fixed: false,
    slots: [
      // Deliberately out of order: the picker sorts by `sort`.
      {
        id: "slot-dessert",
        name: "Dessert",
        name_translations: { ar: "حلو" },
        sort: 1,
        min: 1,
        max: 1,
        default_item_id: null,
        default_size_label: null,
        choices: [
          choice("vanilla", "Vanilla Soft Serve", [
            { label: "small", extra: 0 },
            { label: "large", extra: 1000 },
          ]),
          choice("coffee-ss", "Coffee Soft Serve", [
            { label: "small", extra: 0 },
            { label: "large", extra: 2000 },
          ]),
        ],
      },
      {
        id: "slot-coffee",
        name: "Coffee",
        name_translations: { ar: "قهوة" },
        sort: 0,
        min: 1,
        max: 1,
        default_item_id: null,
        default_size_label: null,
        choices: [choice("latte", "Latte"), choice("americano", "Americano")],
      },
    ],
  },
};

const BROWNIE_BOX = {
  ...COFFEE_COMBO,
  id: "combo-2",
  name: "Brownie Box",
  price: 32000,
  combo: {
    is_fixed: true,
    slots: [
      {
        id: "slot-brownies",
        name: "Brownies",
        name_translations: {},
        sort: 0,
        min: 3,
        max: 3,
        default_item_id: null,
        default_size_label: null,
        choices: [choice("brownie", "Brownies")],
      },
    ],
  },
};

const COMBO_MENU = {
  categories: [{ id: "cat-1", name: "Combos", name_translations: {} }],
  items: [COFFEE_COMBO, BROWNIE_BOX],
  addons: [],
  deals: [],
};

describe("TableOrderingPage — combos", () => {
  beforeEach(() => {
    publicTableMenu.mockReturnValue({ data: COMBO_MENU, isLoading: false, isError: false });
  });

  it("opens the combo picker, not the item customizer, and holds Add until every slot is filled", () => {
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Coffee & Soft Serve/ }));

    // The slots, in the owner's order, and none of the plain item's controls.
    const coffee = screen.getByRole("region", { name: "Coffee" });
    const dessert = screen.getByRole("region", { name: "Dessert" });
    expect(coffee.compareDocumentPosition(dessert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText(/Show all add-ons/)).toBeNull();
    expect(screen.queryByText("one_size")).toBeNull();

    const blocked = screen.getByRole("button", { name: "Choose your Coffee" });
    expect(blocked).toBeDisabled();

    fireEvent.click(within(coffee).getByRole("button", { name: /Latte/ }));
    expect(screen.getByRole("button", { name: "Choose your Dessert" })).toBeDisabled();

    fireEvent.click(within(dessert).getByRole("button", { name: /Vanilla Soft Serve/ }));
    const add = screen.getByRole("button", { name: /^Add · .*200\.00/ });
    expect(add).toBeEnabled();
  });

  it("a size upgrade adds exactly its extra, and the round carries the picks", () => {
    const mutate = vi.fn();
    tableOrder.mockReturnValue({ mutate, isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Coffee & Soft Serve/ }));
    fireEvent.click(screen.getByRole("button", { name: /Latte/ }));
    fireEvent.click(screen.getByRole("button", { name: /Vanilla Soft Serve/ }));

    // The included size says so; the upgrade names its price.
    expect(screen.getByRole("radio", { name: /small.*Included/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /large/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · .*210\.00/ }));

    // In the basket: the combo, with its picks under it.
    expect(screen.getAllByText(/Latte/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Coffee:").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);
    expect(mutate).toHaveBeenCalledTimes(1);
    const body = mutate.mock.calls[0][0].data;
    expect(body.items).toEqual([
      expect.objectContaining({
        menu_item_id: "combo-1",
        size_label: null,
        quantity: 1,
        combo: {
          picks: [
            { slot_id: "slot-coffee", menu_item_id: "latte", size_label: null, quantity: 1 },
            { slot_id: "slot-dessert", menu_item_id: "vanilla", size_label: "large", quantity: 1 },
          ],
        },
      }),
    ]);
  });

  it("a fixed bundle comes filled in: just the quantity and Add", () => {
    const mutate = vi.fn();
    tableOrder.mockReturnValue({ mutate, isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Brownie Box/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · .*320\.00/ }));
    fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);
    expect(mutate.mock.calls[0][0].data.items[0].combo).toEqual({
      picks: [{ slot_id: "slot-brownies", menu_item_id: "brownie", size_label: null, quantity: 3 }],
    });
  });

  it("shows the deal the server will apply, and the total after it", async () => {
    tableCartQuote.mockResolvedValue({
      lines: [{ index: 0, quantity: 1, unit_price: 0, line_total: 32000, deal_minor: 7000 }],
      items_total: 32000,
      deals: [
        {
          deal_rule_id: "deal-1",
          name: "Any 2 bakes for 250",
          name_translations: { ar: "أي ٢ مخبوزات بـ ٢٥٠" },
          times: 1,
          discount: 7000,
          lines: [],
        },
      ],
      deal_discount: 7000,
      total_after_deals: 25000,
    });
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Brownie Box/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · .*320\.00/ }));

    expect((await screen.findAllByText(/Deal · Any 2 bakes for 250/, {}, { timeout: 2000 })).length).toBeGreaterThan(0);
    // The quote was asked for THIS table, with the combo's picks.
    expect(tableCartQuote).toHaveBeenCalledWith(
      "t-7",
      { items: [expect.objectContaining({ menu_item_id: "combo-2", combo: expect.anything() })] },
      undefined,
      expect.anything(),
    );
    // The total the customer sees is the one after the deal (once it has
    // counted there: a changed total tweens from the old figure).
    await waitFor(() => {
      const panelTotal = screen.getAllByText("Total").map((el) => el.parentElement?.textContent ?? "");
      expect(panelTotal.some((txt) => /250\.00/.test(txt))).toBe(true);
    });
    expect(screen.getAllByText(/−.*70\.00/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Deals come off your bill/).length).toBeGreaterThan(0);
  });

  it("a failed send says the server's reason, not just 'try again'", () => {
    const error = new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { code: "COMBO_PICKS_REQUIRED", error: "Bad request: combo picks required" },
    });
    tableOrder.mockReturnValue({ mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: true, error });
    wrap(<TableOrderingPage tableId="t-7" />);
    // With the basket closed the reason arrives as a toast (it once floated above the basket button).
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Choose the items for this combo."), expect.anything());
  });
});

/* ── The dose: dialled at the table, sent with the round ── */

describe("TableOrderingPage — a drink with a dose", () => {
  const AMOUNT = { min: 0, max: 220, step: 5, default: 180, by_size: [{ label: "Small", amount: 140 }], unit: "g", decimals: 1 };
  const LATTE = {
    id: "latte",
    kind: "item",
    name: "Latte",
    name_translations: {},
    description: null,
    category_id: "cat-1",
    price: 3000,
    sizes: [{ label: "Small", price: 3000 }],
    optionals: [],
    allowed_addon_ids: [],
    modifier_groups: [
      {
        group_id: "g-dose",
        name: "Coffee dose",
        name_translations: {},
        selection_type: "multi",
        min_selections: 0,
        max_selections: null,
        is_required: false,
        addon_type: "extra",
        options: [{ option_id: "coffee", name: "Coffee", name_translations: {}, price: 200 }],
      },
    ],
    pricing: {
      id: "latte",
      sizes: [{ label: "Small", price: 3000, is_active: true }],
      groups: [{ id: "g-dose", effect: "adds", amount: AMOUNT, options: [{ id: "coffee", price: 200, is_active: true }] }],
    },
  };
  const DOSE_MENU = {
    categories: [{ id: "cat-1", name: "Coffee", name_translations: {} }],
    items: [LATTE],
    addons: [{ addon_item_id: "coffee", name: "Coffee", name_translations: {}, price: 200, type: "extra", is_available: true }],
    option_pricing: [{ view: { id: "coffee", name: "Coffee", kind: "extra", price: 200 } }],
    deals: [],
  };

  beforeEach(async () => {
    publicTableMenu.mockReturnValue({ data: DOSE_MENU, isLoading: false, isError: false });
    // The shared rule once it knows doses: ticks in, one priced line out.
    const { rules } = await import("@/lib/rules");
    vi.spyOn(rules, "option_charge").mockReturnValue(null);
    vi.spyOn(rules, "price_options").mockImplementation(((_view: unknown, selection: { options?: { id: string; quantity?: number }[] }) => ({
      options: (selection.options ?? [])
        .filter((p) => (p.quantity ?? 0) > 0)
        .map((p) => ({ id: p.id, quantity: 1, unit_price: Math.floor((200 * p.quantity! + 5) / 10), is_swap: false, is_base: false, dose: { ticks: p.quantity, decimals: 1 } })),
      optionals: [],
      option_total: 0,
      optional_total: 0,
    })) as never);
  });

  afterEach(() => vi.restoreAllMocks());

  it("dials the dose in the sheet, shows it in the basket, and sends the amount with the round and the quote", async () => {
    const mutate = vi.fn();
    tableOrder.mockReturnValue({ mutate, isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Latte/ }));

    const dial = screen.getByRole("spinbutton", { name: "Coffee dose" });
    expect(dial).toHaveAttribute("aria-valuetext", "14.0 g");
    fireEvent.click(screen.getByRole("button", { name: "More Coffee dose" }));
    expect(dial).toHaveAttribute("aria-valuetext", "14.5 g");
    // 30.00 for the drink and 29.00 for 14.5 g at 2.00 a gram: the rule's figures.
    fireEvent.click(screen.getByRole("button", { name: /^Add · .*59\.00/ }));

    // In the basket it reads as the kitchen's line will.
    expect(screen.getAllByText(/Coffee 14\.5 g/).length).toBeGreaterThan(0);

    // Dialled (+), so the round and the quote say it was asked for.
    const dose = { addon_item_id: "coffee", quantity: 1, amount: 14.5, amount_asked: true };
    await waitFor(() => expect(tableCartQuote).toHaveBeenCalled(), { timeout: 2000 });
    expect(tableCartQuote.mock.calls[0][1]).toEqual({ items: [expect.objectContaining({ menu_item_id: "latte", size_label: "Small", addons: [dose] })] });

    fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);
    expect(mutate.mock.calls[0][0].data.items).toEqual([expect.objectContaining({ menu_item_id: "latte", quantity: 1, addons: [dose] })]);
  });

  it("a dose left as it opens is sent at its start, not marked asked", async () => {
    const mutate = vi.fn();
    tableOrder.mockReturnValue({ mutate, isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    fireEvent.click(screen.getByRole("button", { name: /Latte/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · / }));
    await waitFor(() => expect(tableCartQuote).toHaveBeenCalled(), { timeout: 2000 });
    const dose = { addon_item_id: "coffee", quantity: 1, amount: 14 };
    expect(tableCartQuote.mock.calls[0][1]).toEqual({ items: [expect.objectContaining({ addons: [dose] })] });
    fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);
    expect(mutate.mock.calls[0][0].data.items).toEqual([expect.objectContaining({ addons: [dose] })]);
  });

  it("an optional sugar: Sada goes with the round as asked for; a second, untouched cup sends no sugar at all", async () => {
    const SUGAR = {
      min: 0,
      max: 40,
      step: 5,
      default: 0,
      unit: "tsp",
      decimals: 1,
      optional: true,
      stops: [
        { label: "Sada", label_ar: "سادة", amount: 0 },
        { label: "Mazboot", label_ar: "مظبوط", amount: 10 },
      ],
    };
    const TURKISH = {
      ...LATTE,
      id: "turkish",
      name: "Turkish coffee",
      modifier_groups: [{ ...LATTE.modifier_groups[0], group_id: "g-sugar", name: "Sugar", options: [{ option_id: "sugar", name: "Sugar", name_translations: {}, price: 0 }] }],
      pricing: { ...LATTE.pricing, id: "turkish", groups: [{ id: "g-sugar", effect: "adds", amount: SUGAR, options: [{ id: "sugar", price: 0, is_active: true }] }] },
    };
    publicTableMenu.mockReturnValue({
      data: { ...DOSE_MENU, items: [TURKISH], addons: [{ addon_item_id: "sugar", name: "Sugar", name_translations: {}, price: 0, type: "extra", is_available: true }], option_pricing: [] },
      isLoading: false,
      isError: false,
    });
    const mutate = vi.fn();
    tableOrder.mockReturnValue({ mutate, isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);

    fireEvent.click(screen.getByRole("button", { name: /Turkish coffee/ }));
    fireEvent.click(within(screen.getByRole("group", { name: "Sugar levels" })).getByRole("button", { name: /Sada/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · / }));
    fireEvent.click(screen.getByRole("button", { name: /Turkish coffee/ }));
    expect(screen.getByRole("spinbutton", { name: "Sugar" })).toHaveAttribute("aria-valuetext", "Not set");
    fireEvent.click(screen.getByRole("button", { name: /^Add · / }));

    const sada = { addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true };
    await waitFor(() => expect(tableCartQuote).toHaveBeenCalled(), { timeout: 2000 });
    await waitFor(() => expect(tableCartQuote.mock.lastCall?.[1].items).toHaveLength(2), { timeout: 2000 });
    expect(tableCartQuote.mock.lastCall?.[1]).toEqual({
      items: [expect.objectContaining({ menu_item_id: "turkish", addons: [sada] }), expect.objectContaining({ menu_item_id: "turkish", addons: [] })],
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);
    expect(mutate.mock.calls[0][0].data.items).toEqual([
      expect.objectContaining({ menu_item_id: "turkish", addons: [sada] }),
      expect.objectContaining({ menu_item_id: "turkish", addons: [] }),
    ]);
  });
});

/* ── Sending a round again (WEB-8: one key per basket, not per page) ── */

describe("TableOrderingPage — sending again after a failure", () => {
  beforeEach(() => {
    publicTableMenu.mockReturnValue({ data: COMBO_MENU, isLoading: false, isError: false });
  });

  /** The connection dropped: nobody knows whether the round reached the kitchen. */
  const lost = () => new AxiosError("Network Error", "ERR_NETWORK");
  const keys = (mutate: ReturnType<typeof vi.fn>) =>
    mutate.mock.calls.map((c) => (c[0] as { data: { idempotency_key: string } }).data.idempotency_key);
  const addBrownies = () => {
    fireEvent.click(screen.getByRole("button", { name: /Brownie Box/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Add · .*320\.00/ }));
  };
  const sendRound = () => fireEvent.click(screen.getAllByRole("button", { name: "Send to kitchen" })[0]);

  it("the same basket sent again carries the same key; a changed basket carries a new one", () => {
    const mutate = vi.fn((_v: unknown, o?: { onError?: (e: unknown) => void }) => o?.onError?.(lost()));
    tableOrder.mockReturnValue({ mutate, reset: vi.fn(), isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    addBrownies();
    sendRound();
    sendRound();
    // The customer adds a second box after the failed send: a different round.
    addBrownies();
    sendRound();

    const [first, again, changed] = keys(mutate);
    expect(again).toBe(first);
    expect(changed).not.toBe(first);
  });

  it("a send whose answer was lost re-reads the bill, so the table sees whether the round landed", () => {
    const refetch = vi.fn();
    publicTable.mockReturnValue({ data: TABLE, isPending: false, isError: false, refetch });
    const mutate = vi.fn((_v: unknown, o?: { onError?: (e: unknown) => void }) => o?.onError?.(lost()));
    tableOrder.mockReturnValue({ mutate, reset: vi.fn(), isPending: false, isError: false });
    wrap(<TableOrderingPage tableId="t-7" />);
    addBrownies();
    sendRound();
    expect(refetch).toHaveBeenCalled();
  });
});
