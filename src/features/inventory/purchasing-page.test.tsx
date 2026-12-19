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
import { toast } from "@/components/ui/toast";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];
let modules: string[] = [];
let ordersData: unknown[] = [];
const api = {
  approvePurchaseOrder: vi.fn(async () => ({})),
  rejectPurchaseOrder: vi.fn(async () => ({})),
  submitPurchaseOrder: vi.fn(async () => ({ status: "ordered" })),
  closePurchaseOrderShort: vi.fn(async () => ({})),
  cancelPurchaseOrder: vi.fn(async () => ({})),
};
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
  approvePurchaseOrder: (...a: unknown[]) => (api.approvePurchaseOrder as (...x: unknown[]) => unknown)(...a),
  rejectPurchaseOrder: (...a: unknown[]) => (api.rejectPurchaseOrder as (...x: unknown[]) => unknown)(...a),
  submitPurchaseOrder: (...a: unknown[]) => (api.submitPurchaseOrder as (...x: unknown[]) => unknown)(...a),
  closePurchaseOrderShort: (...a: unknown[]) => (api.closePurchaseOrderShort as (...x: unknown[]) => unknown)(...a),
  cancelPurchaseOrder: (...a: unknown[]) => (api.cancelPurchaseOrder as (...x: unknown[]) => unknown)(...a),
  sendPurchaseOrder: vi.fn(),
  getPurchaseOrder: vi.fn(),
  deleteSupplier: vi.fn(),
  getGetPurchaseOrderQueryOptions: () => ({ queryKey: ["po"], queryFn: async () => po }),
  useListCatalog: () => ({ data: [] }),
  useListPurchaseOrders: () => ({ data: ordersData, isLoading: false, error: null, refetch: vi.fn() }),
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
let mobile = false;
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mobile }));
vi.mock("@/hooks/use-org-modules", () => ({ useOrgModules: () => modules, useCurrentOrg: () => ({ name: "Acme" }) }));
vi.mock("./po-detail-sheet", () => ({ PoDetailSheet: () => null }));
vi.mock("./purchasing-price-lists-tab", () => ({ PurchasingPriceListsTab: () => <div>price lists tab</div> }));
vi.mock("./purchasing-returns-tab", () => ({ PurchasingReturnsTab: () => <div>returns tab</div> }));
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
  modules = [];
  ordersData = [po, ordered];
  Object.values(api).forEach((f) => f.mockClear());
  reorderData = [{ supplier_id: "s-1", supplier_name: "Test Supplies", lines: [] }];
  dialogProps = null;
  scope = { branchId: "b-1", scopeBranchId: "b-1", isAllBranches: false };
  urlSearch.reset();
  mobile = false;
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

describe("PurchasingPage: payables (approval, send, close short)", () => {
  const toApprove = { ...po, id: "po-3", reference: "PO-300", status: "to_approve", total: 250000, is_late: false };
  const partial = { ...po, id: "po-4", reference: "PO-400", status: "partially_received", total: 1000, is_late: true };

  it("payables off: today's page, no Waiting for you, Price lists, Returns or Total", () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit, Cap.purchasingOrdersApprove, Cap.purchasingPricesRead];
    ordersData = [{ ...toApprove, status: "draft" }];
    mount();
    expect(screen.queryByTestId("po-waiting")).toBeNull();
    expect(screen.queryByRole("tab", { name: /Price lists/ })).toBeNull();
    expect(screen.queryByRole("tab", { name: /Returns/ })).toBeNull();
    expect(screen.queryByText("Total")).toBeNull();
    expect(screen.queryByText("Late")).toBeNull();
  });

  it("payables on: an approver sees Waiting for you, and Approve calls the server", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit, Cap.purchasingOrdersApprove];
    ordersData = [toApprove];
    mount();
    const waiting = screen.getByTestId("po-waiting");
    expect(within(waiting).getByText("Waiting for you")).toBeInTheDocument();
    await userEvent.click(within(waiting).getByRole("button", { name: "Approve" }));
    expect(api.approvePurchaseOrder).toHaveBeenCalledWith("po-3", {});
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Approved and ordered"));
  });

  it("someone who cannot approve sees no Waiting for you and no Approve", () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    ordersData = [toApprove];
    mount();
    expect(screen.queryByTestId("po-waiting")).toBeNull();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("Send back asks for a note and posts it", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit, Cap.purchasingOrdersApprove];
    ordersData = [toApprove];
    mount();
    await userEvent.click(within(screen.getByTestId("po-waiting")).getByRole("button", { name: "Send back with a note" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Send back with a note" });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByRole("textbox"), "Price too high");
    await userEvent.click(confirm);
    expect(api.rejectPurchaseOrder).toHaveBeenCalledWith("po-3", { note: "Price too high" });
  });

  it("submitting that lands in to_approve says Sent for approval", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    api.submitPurchaseOrder.mockResolvedValueOnce({ status: "to_approve" });
    mount();
    const row = screen.getAllByText("Test Supplies")[0].closest("tr") as HTMLElement;
    await userEvent.click(within(row).getByRole("button", { name: "Place order" }));
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Sent for approval"));
  });

  it("a partly received order offers Close short, which needs a reason; a late order wears the Late pill", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    ordersData = [partial];
    mount();
    expect(screen.getByText("Late")).toBeInTheDocument();
    const row = screen.getByText("PO-400").closest("tr") as HTMLElement;
    await userEvent.click(within(row).getByRole("button", { name: "More actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Close short" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Close short" });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByRole("textbox"), "Supplier ran out");
    await userEvent.click(confirm);
    expect(api.closePurchaseOrderShort).toHaveBeenCalledWith("po-4", { reason: "Supplier ran out" });
  });

  it("cancel with payables on takes an optional note", async () => {
    modules = ["payables"];
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
    ordersData = [{ ...po, id: "po-5", reference: "PO-500", status: "ordered" }];
    mount();
    const row = screen.getByText("PO-500").closest("tr") as HTMLElement;
    await userEvent.click(within(row).getByRole("button", { name: "More actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Cancel order" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByRole("textbox"), "Wrong item");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel order" }));
    expect(api.cancelPurchaseOrder).toHaveBeenCalledWith("po-5", { note: "Wrong item" });
  });
});

describe("PurchasingPage — phone cards", () => {
  it("no card names its actions column (\"actions\") in English or Arabic", async () => {
    held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersCreate, Cap.purchasingOrdersEdit, Cap.purchasingSuppliersRead, Cap.purchasingSuppliersEdit];
    mobile = true;
    try {
      await i18n.changeLanguage("ar");
      mount();
      await screen.findAllByText("Test Supplies");
      expect(screen.queryByText(/^actions$/i)).toBeNull();
      urlSearch.reset({ tab: "suppliers" });
      expect(screen.queryByText(/^actions$/i)).toBeNull();
    } finally {
      await i18n.changeLanguage("en");
    }
  });
});
