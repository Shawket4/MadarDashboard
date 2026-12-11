/**
 * The order dialog doubles as "View order" (sweep WEB-21): someone without
 * `purchasing.orders.edit` (purchase_orders:update, what receiving asks) sees
 * the order and its deliveries, with no Receive button and nothing to type.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];
const order = {
  id: "po-1", status: "ordered", supplier_name: "Test Supplies",
  lines: [{ id: "l-1", org_ingredient_id: "milk", ingredient_name: "Milk", quantity_ordered: 10, quantity_received: 0, purchase_unit: "L", line_cost: 50000 }],
};

vi.mock("@/data/api/generated/api", () => ({
  listPoReceipts: vi.fn().mockResolvedValue([]),
  receivePurchaseOrder: vi.fn(),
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
