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
  useReorderSuggestions: () => ({ data: [{ supplier_id: "s-1", supplier_name: "Test Supplies", lines: [] }], isLoading: false, isError: false }),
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
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: "b-1", scopeBranchId: "b-1", isAllBranches: false }) }));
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
vi.mock("./purchase-order-dialog", () => ({ PurchaseOrderDialog: () => null }));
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
