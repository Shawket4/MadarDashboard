/**
 * The order dialog doubles as "View order" (sweep WEB-21): someone without
 * `purchasing.orders.edit` (purchase_orders:update, what receiving asks) sees
 * the order and its deliveries, with no Receive button and nothing to type.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];
let modules: string[] = [];
const receive = vi.fn(async () => ({}));
const order = {
  id: "po-1", status: "ordered", supplier_name: "Test Supplies",
  lines: [{ id: "l-1", org_ingredient_id: "milk", ingredient_name: "Milk", quantity_ordered: 10, quantity_received: 0, purchase_unit: "L", line_cost: 50000 }],
};

vi.mock("@/data/api/generated/api", () => ({
  listPoReceipts: vi.fn().mockResolvedValue([]),
  receivePurchaseOrder: (...a: unknown[]) => (receive as (...x: unknown[]) => unknown)(...a),
  useGetPurchaseOrder: () => ({ data: order, isLoading: false }),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("./archive", () => ({ useArchivedIngredientIds: () => new Set(), ArchivedBadge: () => null }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-org-modules", () => ({ useOrgModules: () => modules }));
vi.mock("./lib", async (orig) => ({ ...(await orig<typeof import("./lib")>()), invalidateInventory: vi.fn() }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ReceiveDialog } = await import("./receive-dialog");

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReceiveDialog poId="po-1" open onOpenChange={vi.fn()} />
    </QueryClientProvider>,
  );
const receiveButtons = () => screen.queryAllByRole("button", { name: "Receive" });

beforeEach(() => {
  held = [];
  modules = [];
  receive.mockClear();
});

describe("ReceiveDialog", () => {
  it("read-only: no Receive, and the quantities cannot be typed", () => {
    held = [Cap.purchasingOrdersRead];
    mount();
    expect(receiveButtons()).toEqual([]);
    for (const input of screen.getAllByRole("spinbutton")) expect(input).toBeDisabled();
  });

  it("with purchasing.orders.edit: Receive", () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    mount();
    expect(receiveButtons()).toHaveLength(1);
  });
});

describe("ReceiveDialog: payables", () => {
  const qtyInput = () => screen.getAllByRole("spinbutton")[0];

  it("off: no delivery note field", () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    mount();
    expect(screen.queryByLabelText("Delivery note")).toBeNull();
  });

  it("on: the delivery note goes with the receipt, and a short arrival says what stays on backorder", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    mount();
    fireEvent.change(qtyInput(), { target: { value: "4" } });
    expect(screen.getByTestId("po-arrived-of")).toHaveTextContent("4 of 10 arrived · 6 stay on backorder");
    fireEvent.change(screen.getByLabelText("Delivery note"), { target: { value: "DN-77" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Receive" }).at(-1)!);
    await waitFor(() => expect(receive).toHaveBeenCalled());
    const body = (receive.mock.calls[0] as unknown[])[1] as { delivery_note_ref?: string; lines: { accept_over?: boolean }[] };
    expect(body.delivery_note_ref).toBe("DN-77");
    expect(body.lines[0].accept_over).toBeUndefined();
  });

  it("an approver accepting the extra needs a note, and it goes out with accept_over", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit, Cap.purchasingOrdersApprove];
    mount();
    fireEvent.change(qtyInput(), { target: { value: "12" } });
    const save = screen.getAllByRole("button", { name: "Receive" }).at(-1)!;
    // Over the order and not accepted: held.
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole("switch", { name: "Accept the extra" }));
    // Accepted but unexplained: still held.
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Why accept the extra?"), { target: { value: "Supplier bonus" } });
    expect(save).not.toBeDisabled();
    fireEvent.click(save);
    await waitFor(() => expect(receive).toHaveBeenCalled());
    const body = (receive.mock.calls[0] as unknown[])[1] as { over_note?: string; lines: { accept_over?: boolean }[] };
    expect(body.over_note).toBe("Supplier bonus");
    expect(body.lines[0].accept_over).toBe(true);
  });

  it("someone who cannot approve gets no toggle (the server decides)", () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    mount();
    fireEvent.change(qtyInput(), { target: { value: "12" } });
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Receive" }).at(-1)).not.toBeDisabled();
  });
});
