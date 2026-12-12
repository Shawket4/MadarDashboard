/**
 * Cash movement: one `client_ref` per movement across retries (sweep
 * FDASH-W2-11, the same rule as the Flutter dashboard). The server answers a
 * client_ref it has already seen with that movement, so Save after an answer
 * that never came is the same pay-out, never a second one. A movement with no
 * answer reads "Couldn't confirm the save — checking…".
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

// jsdom has no layout: cmdk scrolls the active option into view on open.
Element.prototype.scrollIntoView ??= () => {};

const mutate = vi.fn();
vi.mock("./api", () => ({ useAddCashMovement: () => ({ mutate, isPending: false }) }));

// Who may name the item a stock purchase bought: inventory.read, on a plan with inventory.
let held: string[] = [];
let hasInventory = true;
const catalogCalls: { orgId: string; params: unknown; enabled: boolean | undefined }[] = [];
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held as never, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-plan", () => ({ useHasFeature: () => hasInventory }));
vi.mock("@/data/api/generated/api", () => ({
  useListCatalog: (orgId: string, params: unknown, opts?: { query?: { enabled?: boolean } }) => {
    catalogCalls.push({ orgId, params, enabled: opts?.query?.enabled });
    return {
      data: opts?.query?.enabled
        ? [
            { id: "ing_milk", name: "Full-cream milk", category_name: "Dairy", is_active: true, archived_at: null },
            { id: "ing_sugar", name: "Sugar", category_name: "Dry", is_active: true, archived_at: null },
            // Switched off for the season, not archived: `status=active` still returns it.
            { id: "ing_syrup", name: "Pumpkin syrup", category_name: "Syrups", is_active: false, archived_at: null },
            { id: "ing_beans", name: "Old beans", category_name: "Coffee", is_active: true, archived_at: "2026-09-01T00:00:00Z" },
          ]
        : undefined,
    };
  },
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CashMovementDialog } = await import("./cash-movement-dialog");
const { toast } = await import("@/components/ui/toast");

type Call = [
  { tillId: string; data: { amount: number; note: string; client_ref?: string; payout_type?: string; payout_item_id?: string } },
  { onSuccess: () => void; onError: (e: unknown) => void },
];
const calls = () => mutate.mock.calls as Call[];

/** What the client gives a save that got no answer. */
function lostAnswer(): AxiosError {
  const e = new AxiosError("Network Error", "ERR_NETWORK", { headers: new AxiosHeaders(), method: "post", url: "/tills/t1/cash-movements" });
  (e as AxiosError & { saveUnconfirmed?: boolean }).saveUnconfirmed = true;
  return e;
}

beforeEach(() => {
  mutate.mockReset();
  held = ["inventory.read"];
  hasInventory = true;
  catalogCalls.length = 0;
});

async function fill(amount: string, note: string) {
  const a = screen.getByLabelText("Amount");
  await userEvent.clear(a);
  await userEvent.type(a, amount);
  const n = screen.getByLabelText("Notes");
  await userEvent.clear(n);
  await userEvent.type(n, note);
}
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("CashMovementDialog: Save again after no answer", () => {
  it("is the same movement: the same client_ref, and the words say it may be saved", async () => {
    mutate.mockImplementationOnce((_v, o: Call[1]) => o.onError(lostAnswer()));
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await fill("20", "Supplier");
    await save();
    expect(toast.error).toHaveBeenCalledWith("Couldn't confirm the save — checking…");
    await save();
    expect(calls()).toHaveLength(2);
    const ref = calls()[0][0].data.client_ref;
    expect(ref).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls()[1][0].data.client_ref).toBe(ref);
  });

  it("another amount is another movement: a new client_ref", async () => {
    mutate.mockImplementationOnce((_v, o: Call[1]) => o.onError(lostAnswer()));
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await fill("20", "Change");
    await save();
    await fill("25", "Change");
    await save();
    expect(calls()[1][0].data.client_ref).not.toBe(calls()[0][0].data.client_ref);
  });
});

describe("CashMovementDialog: what a pay-out was for", () => {
  const out = () => userEvent.click(screen.getByRole("button", { name: "Cash out" }));
  const saveButton = () => screen.getByRole("button", { name: "Save" });

  it("asks the type for Cash out, with none picked: Save waits for it and says why", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await fill("50", "Cleaning supplies");
    for (const name of ["Expense", "Stock purchase", "Owner withdrawal", "Staff payment", "Bank deposit"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
    }
    expect(screen.getByText("Pick what the pay-out was for.")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Expense" }));
    expect(screen.queryByText("Pick what the pay-out was for.")).not.toBeInTheDocument();
    await save();
    expect(calls()[0][0].data).toMatchObject({ amount: -5000, note: "Cleaning supplies", payout_type: "expense" });
    expect(calls()[0][0].data).not.toHaveProperty("payout_item_id");
  });

  it("sends neither field for Cash in", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    expect(screen.queryByText("What was it for?")).not.toBeInTheDocument();
    await fill("20", "Float top-up");
    await save();
    expect(calls()[0][0].data).not.toHaveProperty("payout_type");
    expect(calls()[0][0].data).not.toHaveProperty("payout_item_id");
  });

  it("a stock purchase may name the inventory item it bought", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await fill("80", "Milk from the corner shop");
    expect(screen.queryByText("What was bought")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    expect(screen.getByText("Optional: an item from your inventory. Nothing is added to stock.")).toBeInTheDocument();
    expect(catalogCalls.at(-1)).toEqual({ orgId: "org-1", params: { status: "active" }, enabled: true });

    await userEvent.click(screen.getByRole("combobox", { name: "What was bought" }));
    await userEvent.click(await screen.findByRole("option", { name: "Full-cream milk" }));
    await save();
    expect(calls()[0][0].data).toMatchObject({ payout_type: "stock_purchase", payout_item_id: "ing_milk" });
  });

  it("offers only items that are switched on and not archived", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    await userEvent.click(screen.getByRole("combobox", { name: "What was bought" }));
    await screen.findByRole("option", { name: "Full-cream milk" });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining("Full-cream milk"), expect.stringContaining("Sugar")]),
    );
    expect(screen.queryByRole("option", { name: /Pumpkin syrup/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Old beans/ })).not.toBeInTheDocument();
  });

  it("asks in the till's order: direction, amount, what it was for, the item, the note", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    const order = [
      screen.getByRole("group", { name: "Direction" }),
      screen.getByLabelText("Amount"),
      screen.getByRole("group", { name: "What was it for?" }),
      screen.getByRole("combobox", { name: "What was bought" }),
      screen.getByLabelText("Notes"),
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("a stock purchase with no item sends the type alone; another type drops the item", async () => {
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await fill("80", "Vegetables");
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    await userEvent.click(screen.getByRole("combobox", { name: "What was bought" }));
    await userEvent.click(await screen.findByRole("option", { name: "Sugar" }));
    await userEvent.click(screen.getByRole("button", { name: "Expense" }));
    await save();
    expect(calls()[0][0].data).toMatchObject({ payout_type: "expense" });
    expect(calls()[0][0].data).not.toHaveProperty("payout_item_id");
  });

  it("hides the item picker without inventory.read, or on a plan without inventory, and asks nothing", async () => {
    held = [];
    const { unmount } = render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    expect(screen.queryByText("What was bought")).not.toBeInTheDocument();
    expect(catalogCalls.every((c) => c.enabled === false)).toBe(true);
    unmount();

    held = ["inventory.read"];
    hasInventory = false;
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await userEvent.click(screen.getByRole("button", { name: "Stock purchase" }));
    expect(screen.queryByText("What was bought")).not.toBeInTheDocument();
  });

  it("another type after a Save with no answer is another movement: a new client_ref", async () => {
    mutate.mockImplementationOnce((_v, o: Call[1]) => o.onError(lostAnswer()));
    render(<CashMovementDialog tillId="t1" open onOpenChange={vi.fn()} />);
    await out();
    await fill("30", "Paid out");
    await userEvent.click(screen.getByRole("button", { name: "Expense" }));
    await save();
    await userEvent.click(screen.getByRole("button", { name: "Staff payment" }));
    await save();
    expect(calls()[1][0].data.payout_type).toBe("staff_payment");
    expect(calls()[1][0].data.client_ref).not.toBe(calls()[0][0].data.client_ref);
  });
});
