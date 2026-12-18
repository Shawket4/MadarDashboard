/**
 * The order → member link: the member's name opens the person (a member is a
 * customer under the same id) for someone who may read either side of them,
 * stays plain text otherwise, and a deleted member is never a link.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { OrderFull } from "@/data/api/generated/models";

let held: string[] = [];
let order: Partial<OrderFull> = {};
let delivery: Record<string, unknown> | undefined;
const useGetCustomer = vi.fn();

vi.mock("@/data/api/generated/api", () => ({
  // The order flow's steps: this sale was never tracked.
  useOrderFlowOrderSteps: () => ({ data: undefined }),
  useGetOrder: () => ({ data: order, isLoading: false }),
  useListCatalog: () => ({ data: [] }),
  useGetDeliveryOrder: () => ({ data: delivery }),
  useGetCustomer: (...a: unknown[]) => useGetCustomer(...a),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});
vi.mock("@/features/customers/customer-detail-sheet", () => ({
  CustomerDetailSheet: ({ customerId, readOnly, onOpenOrder }: { customerId: string | null; readOnly?: boolean; onOpenOrder: (id: string) => void }) =>
    customerId ? (
      <div data-testid="member-sheet" data-member={customerId} data-read-only={String(!!readOnly)}>
        <button onClick={() => onOpenOrder("o-2")}>other order</button>
        <button onClick={() => onOpenOrder("o-1")}>this order</button>
      </div>
    ) : null,
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { OrderDetailSheet } = await import("./order-detail-sheet");

const baseOrder = {
  id: "o-1",
  order_number: 12,
  status: "completed",
  order_type: "dine_in",
  items: [],
  payments: [],
  created_at: "2026-09-10T10:00:00Z",
  loyalty_customer_id: "m-1",
  loyalty_member_name: "Sara Ali",
} as unknown as Partial<OrderFull>;

function mount() {
  const onSwitchOrder = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <OrderDetailSheet orderId="o-1" open onOpenChange={() => {}} onSwitchOrder={onSwitchOrder} />
    </QueryClientProvider>,
  );
  return { onSwitchOrder };
}

beforeEach(() => {
  order = { ...baseOrder };
  delivery = undefined;
  useGetCustomer.mockReset().mockReturnValue({ data: undefined });
});

describe("OrderDetailSheet — the loyalty member", () => {
  it.each([["loyalty.read"], ["loyalty.members.list"], ["customers.view"]])("with %s the name opens the person by the same id, read-only", async (cap) => {
    held = [cap];
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Sara Ali" }));
    const sheet = screen.getByTestId("member-sheet");
    expect(sheet).toHaveAttribute("data-member", "m-1");
    expect(sheet).toHaveAttribute("data-read-only", "true");
  });

  it("without any of them the name is plain text", () => {
    held = [];
    mount();
    expect(screen.getByText("Sara Ali")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sara Ali" })).not.toBeInTheDocument();
  });

  it("a deleted member is never a link", () => {
    held = ["loyalty.read"];
    order = { ...baseOrder, loyalty_member_name: null };
    mount();
    expect(screen.getByText("Deleted member")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Deleted member" })).not.toBeInTheDocument();
  });

  it("another of the member's orders switches the sheet; this one only closes the member", async () => {
    held = ["loyalty.read"];
    const { onSwitchOrder } = mount();
    await userEvent.click(screen.getByRole("button", { name: "Sara Ali" }));
    await userEvent.click(screen.getByRole("button", { name: "this order" }));
    expect(onSwitchOrder).not.toHaveBeenCalled();
    expect(screen.queryByTestId("member-sheet")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Sara Ali" }));
    await userEvent.click(screen.getByRole("button", { name: "other order" }));
    expect(onSwitchOrder).toHaveBeenCalledWith("o-2");
  });
});

describe("OrderDetailSheet — the customer", () => {
  const withCustomer = { ...baseOrder, loyalty_customer_id: null, loyalty_member_name: null, customer_id: "c-9", customer_name: "Omar" };

  it("with customers.view the name on the order opens the customer", async () => {
    held = ["customers.view"];
    order = withCustomer;
    mount();
    await userEvent.click(screen.getByRole("button", { name: "Omar" }));
    expect(screen.getByTestId("member-sheet")).toHaveAttribute("data-member", "c-9");
  });

  it("a loyalty read is not customers.view: the customer's name stays text", () => {
    held = ["loyalty.read"];
    order = withCustomer;
    mount();
    expect(screen.getByText("Omar")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Omar" })).not.toBeInTheDocument();
  });

  it("an order with no customer_id is never a link", () => {
    held = ["customers.view"];
    order = { ...withCustomer, customer_id: null };
    mount();
    expect(screen.queryByRole("button", { name: "Omar" })).not.toBeInTheDocument();
  });

  it("a one-time order for someone else says who ordered and who the driver calls", () => {
    held = ["customers.view"];
    order = { ...withCustomer, order_type: "delivery", delivery_order_id: "d-1", delivery: { channel: "outside", customer_phone: "201000000002" } } as never;
    delivery = { id: "d-1", contact_override: true, customer_name: "Omar", customer_phone: "201000000002" };
    useGetCustomer.mockReturnValue({ data: { customer: { id: "c-9", name: "Sara Ali" } } });
    mount();
    expect(screen.getByRole("note")).toHaveTextContent("Ordered by Sara Ali for Omar · +20 100 000 0002");
  });

  it("an ordinary delivery carries no such note, and the customer is not fetched for one", () => {
    held = ["customers.view"];
    order = { ...withCustomer, order_type: "delivery", delivery_order_id: "d-1", delivery: { channel: "outside", customer_phone: "201000000002" } } as never;
    delivery = { id: "d-1", contact_override: false, customer_name: "Omar", customer_phone: "201000000002" };
    mount();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    const opts = useGetCustomer.mock.calls[useGetCustomer.mock.calls.length - 1][1] as { query: { enabled: boolean } };
    expect(opts.query.enabled).toBe(false);
  });
});

describe("OrderDetailSheet — who sold it (TELLER_PICK)", () => {
  /** The value beside a row's label. */
  const rowValue = (label: string) => screen.getByText(label, { selector: "span" }).nextElementSibling?.textContent;
  const people = { teller_id: "u-mona", teller_name: "Mona Adel", started_by: null, started_by_name: null };

  beforeEach(() => {
    held = [];
  });

  it("the Teller is the person picked at checkout, and Signed in names who was signed in", () => {
    order = { ...baseOrder, ...people, sold_by: "u-karim", sold_by_name: "Karim Saleh" } as never;
    mount();
    expect(rowValue("Teller")).toBe("Karim Saleh");
    expect(rowValue("Signed in")).toBe("Mona Adel");
  });

  it("says Signed in in formal Arabic, beside the Teller's own word (الصراف)", async () => {
    order = { ...baseOrder, ...people, sold_by: "u-karim", sold_by_name: "Karim Saleh" } as never;
    await i18n.changeLanguage("ar");
    try {
      mount();
      expect(rowValue("الصراف")).toBe("Karim Saleh");
      expect(rowValue("مسجّل الدخول")).toBe("Mona Adel");
    } finally {
      // Unmount first: a language switch under a mounted tree re-renders it outside act.
      cleanup();
      await i18n.changeLanguage("en");
    }
  });

  it("no Signed in row when the signed-in person picked themselves", () => {
    order = { ...baseOrder, ...people, sold_by: "u-mona", sold_by_name: "Mona Adel" } as never;
    mount();
    expect(rowValue("Teller")).toBe("Mona Adel");
    expect(screen.queryByText("Signed in")).not.toBeInTheDocument();
  });

  it("with nobody picked it reads as before: the signed-in person, no Signed in row", () => {
    order = { ...baseOrder, ...people, sold_by: null, sold_by_name: null } as never;
    mount();
    expect(rowValue("Teller")).toBe("Mona Adel");
    expect(screen.queryByText("Signed in")).not.toBeInTheDocument();
  });

  it("Started by still compares against the signed-in person", () => {
    order = { ...baseOrder, ...people, sold_by: "u-karim", sold_by_name: "Karim Saleh", started_by: "u-karim", started_by_name: "Karim Saleh" } as never;
    mount();
    expect(rowValue("Started by")).toBe("Karim Saleh");
    order = { ...baseOrder, ...people, sold_by: "u-karim", sold_by_name: "Karim Saleh", started_by: "u-mona", started_by_name: "Mona Adel" } as never;
    cleanup();
    mount();
    expect(screen.queryByText("Started by")).not.toBeInTheDocument();
  });
});

describe("OrderDetailSheet — a sale split across the people who served it", () => {
  const rowValue = (label: string) => screen.getByText(label, { selector: "span" }).nextElementSibling?.textContent;
  const line = (id: string, name: string, quantity: number, served_by?: unknown) => ({
    id,
    order_id: "o-1",
    item_name: name,
    name_translations: {},
    size_label: null,
    quantity,
    unit_price: 4500,
    line_total: 4500 * quantity,
    addons: [],
    optionals: [],
    ...(served_by ? { served_by } : {}),
  });
  const share = (person: string, name: string, units: number, total: number, tip: number) => ({
    person,
    name,
    units,
    subtotal: total,
    discount: 0,
    tax: 0,
    service_charge: 0,
    delivery_fee: 0,
    total,
    tip,
    refunded: 0,
  });
  const splitOrder = {
    ...baseOrder,
    teller_id: "u-mona",
    teller_name: "Mona Adel",
    sold_by: "u-karim",
    sold_by_name: "Karim Saleh",
    subtotal: 18000,
    total_amount: 18000,
    tip_amount: 1000,
    serve_shares: [share("u-karim", "Karim Saleh", 3, 13500, 700), share("u-sara", "Sara Ali", 1, 4500, 300)],
    items: [
      line("li-1", "Latte", 3, [
        { person: "u-karim", name: "Karim Saleh", units: 2 },
        { person: "u-sara", name: "Sara Ali", units: 1 },
      ]),
      line("li-2", "Mocha", 1, [{ person: "u-karim", name: "Karim Saleh", units: 1 }]),
    ],
  };

  beforeEach(() => {
    held = [];
  });

  it("names everyone as the Teller, and each line says who served it (units where divided)", () => {
    order = splitOrder as never;
    mount();
    expect(rowValue("Teller")).toBe("Karim Saleh, Sara Ali");
    expect(rowValue("Signed in")).toBe("Mona Adel");
    const lines = screen.getAllByTestId("line-served-by").map((n) => n.textContent);
    expect(lines).toEqual(["Served by Karim Saleh 2 · Sara Ali 1", "Served by Karim Saleh"]);
  });

  it("shows the tip by person under the tip", () => {
    order = splitOrder as never;
    mount();
    const tip = screen.getByTestId("tip-split").textContent ?? "";
    expect(tip).toContain("Karim Saleh");
    expect(tip).toContain("Sara Ali");
    expect(tip.indexOf("Karim Saleh")).toBeLessThan(tip.indexOf("Sara Ali"));
  });

  // W2WEB-F3: the tip is never inside total_amount (madar-money: subtotal − discount + tax + service +
  // delivery), so a Tip line above Total reads as one of the figures that add up to it.
  it("puts the tip under the total, which it is not part of", () => {
    order = splitOrder as never;
    mount();
    const total = screen.getByText("Total");
    const tip = screen.getByText("Tip");
    expect(total.compareDocumentPosition(tip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(total.compareDocumentPosition(screen.getByTestId("tip-split")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("a line that went its own way says Dine in or Pickup; the others say nothing", () => {
    order = {
      ...splitOrder,
      serve_shares: null,
      items: [{ ...line("li-1", "Latte", 3), service_mode: "dine_in" }, line("li-2", "Mocha", 1)],
    } as never;
    mount();
    const all = Array.from(document.body.querySelectorAll("[data-service-mode='dine_in']"));
    expect(all.map((n) => n.textContent)).toEqual(["Dine in"]);
  });

  it("a sale one person served shows neither", () => {
    order = { ...splitOrder, serve_shares: null, items: [line("li-1", "Latte", 3), line("li-2", "Mocha", 1)] } as never;
    mount();
    expect(rowValue("Teller")).toBe("Karim Saleh");
    expect(screen.queryByTestId("line-served-by")).not.toBeInTheDocument();
    expect(screen.queryByTestId("tip-split")).not.toBeInTheDocument();
  });
});

/**
 * "Void order" asks what the server asks: `orders.void`, and that this sale is
 * within its limits (own sales only, a maximum age). It was shown to everyone
 * on every completed sale, so a manager whose void right was off or limited
 * filled in the reason and got a 403 (sweep WEB-11).
 */
describe("OrderDetailSheet — Void order", () => {
  const mountWithVoid = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <OrderDetailSheet orderId="o-1" open onOpenChange={() => {}} onVoid={vi.fn()} />
      </QueryClientProvider>,
    );

  it("is not offered without orders.void", () => {
    held = [];
    mountWithVoid();
    expect(screen.queryByRole("button", { name: "Void order" })).toBeNull();
  });

  it("is offered with orders.void", () => {
    held = ["orders.void"];
    mountWithVoid();
    expect(screen.getByRole("button", { name: "Void order" })).toBeEnabled();
  });
});

/**
 * The sheet's gross profit is the server's profit measure (analytics `profit`):
 * net revenue (total − tax − delivery fee: the tax is the state's, the fee the
 * courier's) minus the cost of goods, and the % is of that net revenue. It
 * counted the tax and the delivery fee as profit (sweep WEB-13).
 */
describe("OrderDetailSheet — gross profit", () => {
  const withCost = (over: Record<string, unknown>) => {
    held = [];
    order = {
      ...baseOrder,
      loyalty_customer_id: null,
      loyalty_member_name: null,
      items: [{ id: "li-1", menu_item_id: "m-1", item_name: "Latte", quantity: 1, unit_price: 10000, line_total: 10000, line_cost: 4000, cost_missing: false, addons: [] }],
      ...over,
    } as unknown as Partial<OrderFull>;
    mount();
    return screen.getByText(/Gross profit/).parentElement?.textContent ?? "";
  };

  it("leaves out an exclusive tax: 100.00 + 14.00 tax, cost 40.00 → 60.00 (60%)", () => {
    const line = withCost({ subtotal: 10000, tax_amount: 1400, delivery_fee: 0, total_amount: 11400 });
    expect(line).toMatch(/60\.00/);
    expect(line).toMatch(/60(\.0)?\s?%/);
  });

  it("leaves out the delivery fee too", () => {
    const line = withCost({ subtotal: 10000, tax_amount: 1400, delivery_fee: 3000, total_amount: 14400 });
    expect(line).toMatch(/60\.00/);
  });
});

/**
 * Sweep ADMW-W2-9: the service charge is inside the total, so the sheet states it,
 * or its lines never add up to the Total it shows.
 */
describe("OrderDetailSheet — the service charge", () => {
  const served = { ...baseOrder, subtotal: 10000, discount_amount: 0, service_charge_amount: 1200, tax_amount: 1568, delivery_fee: 0, total_amount: 12768 };

  it("has its own line when the bill carries one", () => {
    held = [];
    order = served;
    mount();
    const line = screen.getByText("Service charge").parentElement!;
    expect(line).toHaveTextContent("12.00");
  });

  it("says nothing when the bill has none", () => {
    held = [];
    order = { ...served, service_charge_amount: 0, total_amount: 11400, tax_amount: 1400 };
    mount();
    expect(screen.queryByText("Service charge")).not.toBeInTheDocument();
  });
});
