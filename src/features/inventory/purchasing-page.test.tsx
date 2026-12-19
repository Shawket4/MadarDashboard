/**
 * Purchasing offers a write only to someone the server lets do it (sweep
 * WEB-21): "New purchase order" and "Create draft PO" ask for
 * `purchasing.orders.create`; "Place order", "Receive" and "Cancel order" for
 * `purchasing.orders.edit`; "New supplier", Edit and Delete for the supplier
 * caps. A read-only role (an owner's "Viewer") saw them all and got a 403.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];
let reorderData: unknown[] = [{ supplier_id: "s-1", supplier_name: "Test Supplies", lines: [] }];
let dialogProps: Record<string, unknown> | null = null;
let scope = { branchId: "b-1" as string | null, scopeBranchId: "b-1", isAllBranches: false };

const po = {
  id: "po-1", branch_id: "b-1", supplier_id: "s-1", supplier_name: "Test Supplies", status: "draft",
  expected_at: null, created_at: "2026-12-01T08:00:00Z", total_cost: 10000, line_count: 1,
};
const ordered = { ...po, id: "po-2", status: "ordered" };
const supplier = { id: "s-1", name: "Test Supplies", contact_name: null, email: null, phone: null, is_active: true };

vi.mock("@tanstack/react-router", async () => (await import("@/test/url-search-mock")).routerMock({ Link: (p: { children: ReactNode }) => <a>{p.children}</a> }));
vi.mock("@/data/api/generated/api", () => ({
  cancelPurchaseOrder: vi.fn(),
  deleteSupplier: vi.fn(),
  submitPurchaseOrder: vi.fn(),
  getGetPurchaseOrderQueryOptions: () => ({ queryKey: ["po"], queryFn: async () => po }),
  useListCatalog: () => ({ data: [] }),
  useListPurchaseOrders: () => ({ data: [po, ordered], isLoading: false, error: null, refetch: vi.fn() }),
  useListSuppliers: () => ({ data: [supplier], isLoading: false, error: null, refetch: vi.fn() }),
  useReorderSuggestions: () => ({ data: reorderData, isLoading: false, isError: false }),
  useListBranches: () => ({ data: [] }),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => null }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => scope }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/components/app/page", () => ({
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ actions, below }: { actions?: ReactNode; below?: ReactNode }) => (
    <header>
      {actions}
      {below}
    </header>
  ),
}));
vi.mock("./purchase-order-dialog", () => ({ PurchaseOrderDialog: (p: Record<string, unknown>) => { dialogProps = p; return null; } }));
vi.mock("./receive-dialog", () => ({ ReceiveDialog: () => null }));
vi.mock("./supplier-dialog", () => ({ SupplierDialog: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { urlSearch } = await import("@/test/url-search-mock");
const { PurchasingPage } = await import("./purchasing-page");

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PurchasingPage />
    </QueryClientProvider>,
  );

const writes = () =>
  ["New purchase order", "Place order", "Receive"].filter((name) => screen.queryAllByRole("button", { name }).length > 0);

async function rowMenu(name: string): Promise<string[]> {
  const row = screen.getAllByText(name)[0].closest("tr") as HTMLElement;
  await userEvent.click(within(row).getByRole("button", { name: "More actions" }));
  return (await screen.findAllByRole("menuitem")).map((m) => m.textContent ?? "");
}

beforeEach(() => {
  held = [];
  reorderData = [{ supplier_id: "s-1", supplier_name: "Test Supplies", lines: [] }];
  dialogProps = null;
  scope = { branchId: "b-1", scopeBranchId: "b-1", isAllBranches: false };
  urlSearch.reset();
});

describe("PurchasingPage — orders", () => {
  it("read-only: no New purchase order, Place order, Receive or Cancel order", async () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingSuppliersRead];
    mount();
    expect(writes()).toEqual([]);
    const items = await rowMenu("Test Supplies");
    expect(items).toEqual(["View order"]);
  });

  it("with the order caps: all of them", async () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersCreate, Cap.purchasingOrdersEdit];
    mount();
    expect(writes()).toEqual(["New purchase order", "Place order", "Receive"]);
    expect(await rowMenu("Test Supplies")).toContain("Cancel order");
  });
});

describe("PurchasingPage — suppliers and reorder", () => {
  it("read-only: no New supplier, no Edit or Delete, no Create draft PO", async () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingSuppliersRead];
    urlSearch.reset({ tab: "suppliers" });
    const { unmount } = mount();
    expect(screen.queryByRole("button", { name: "New supplier" })).toBeNull();
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    unmount();
    urlSearch.reset({ tab: "reorder" });
    mount();
    expect(screen.queryByRole("button", { name: "Create draft PO" })).toBeNull();
  });

  it("with the supplier caps: New supplier, Edit and Delete", async () => {
    held = [Cap.purchasingSuppliersRead, Cap.purchasingSuppliersCreate, Cap.purchasingSuppliersEdit, Cap.purchasingSuppliersDelete];
    urlSearch.reset({ tab: "suppliers" });
    mount();
    expect(screen.getByRole("button", { name: "New supplier" })).toBeInTheDocument();
    expect(await rowMenu("Test Supplies")).toEqual(["Edit", "Delete"]);
  });
});

const line = (over: Record<string, unknown>) => ({
  org_ingredient_id: "i-1", ingredient_name: "Flour", unit: "kg", on_hand: 100, par_min: 150, par_max: 600,
  on_order: 0, on_order_draft: 0, in_transit: 0, covered: false, pack_unit: null, pack_size: null,
  suggested_qty: 500, suggested_packs: null, open_orders: [], branch_id: "b-1", branch_name: "Factory", ...over,
});
const group = (lines: unknown[], over: Record<string, unknown> = {}) => ({
  supplier_id: "s-1", supplier_name: "Delta Mills", branch_id: "b-1", branch_name: "Factory", branch_kind: "warehouse", lines, ...over,
});

describe("PurchasingPage — reorder netting", () => {
  it("a covered row says Nothing to order, with the hint and the open order", () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersCreate];
    urlSearch.reset({ tab: "reorder" });
    reorderData = [group([line({ covered: true, suggested_qty: 0, on_order: 500, open_orders: [{ id: "po-221-xxxxxxxx", reference: "PO-221", status: "ordered", supplier_name: "Delta Mills", quantity: 500 }] })])];
    mount();
    expect(screen.getByText("Nothing to order")).toBeInTheDocument();
    expect(screen.getByText("PO-221 · Delta Mills")).toBeInTheDocument();
    expect(screen.getByText("Already on order or on the way, so it is not suggested twice.")).toBeInTheDocument();
    // Nothing is suggested in this group, so there is no draft to create.
    expect(screen.queryByRole("button", { name: "Create draft PO" })).toBeNull();
  });

  it("a packed item shows 500 kg · 10 sacks and drafts in packs, skipping covered lines", async () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersCreate];
    urlSearch.reset({ tab: "reorder" });
    reorderData = [group([
      line({ suggested_qty: 500, suggested_packs: 10, pack_unit: "sack", pack_size: 50 }),
      line({ org_ingredient_id: "i-2", ingredient_name: "Sugar", covered: true, suggested_qty: 0 }),
      line({ org_ingredient_id: "i-3", ingredient_name: "Salt", suggested_qty: 20 }),
    ])];
    mount();
    expect(screen.getByText("500 kg · 10 sack")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create draft PO" }));
    expect(dialogProps).toMatchObject({
      prefillBranchId: "b-1",
      prefillSupplierId: "s-1",
      prefillLines: [
        { org_ingredient_id: "i-1", quantity_ordered: 10, purchase_unit: "sack" },
        { org_ingredient_id: "i-3", quantity_ordered: 20 },
      ],
    });
  });

  it("works under All branches: a Place column and a group per place and supplier", () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersCreate];
    scope = { branchId: null, scopeBranchId: "00000000-0000-0000-0000-000000000000", isAllBranches: true };
    urlSearch.reset({ tab: "reorder" });
    reorderData = [group([line({})])];
    mount();
    expect(screen.getAllByText("Place").length).toBeGreaterThan(0);
    expect(screen.getByText("Factory · Delta Mills")).toBeInTheDocument();
  });
});
