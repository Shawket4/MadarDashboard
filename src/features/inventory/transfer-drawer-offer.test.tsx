/**
 * An offer (the sender proposed it) is answered as it stands: the receiving side gets Accept and Decline,
 * never the edit-lines dialog, Send now, a dispatch, or a read of the sender's stock (walk finding, D1).
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  acceptTransfer: vi.fn(),
  dispatchTransfer: vi.fn(),
  confirm: vi.fn(),
}));

vi.mock("@/data/api/generated/api", () => ({
  acceptTransfer: api.acceptTransfer,
  cancelStockTransfer: vi.fn(),
  declineTransfer: vi.fn(),
  dispatchTransfer: api.dispatchTransfer,
  receiveTransfer: vi.fn(),
  closeTransfer: vi.fn(),
  resolveTransferDifference: vi.fn(),
  useGetInventorySettings: () => ({ data: { transfer_rule: "request_accept" } }),
}));
vi.mock("@/data/authz/use-authz", () => ({ useAuthzAt: () => ({ can: () => true }) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("./archive", () => ({ useArchivedIngredientIds: () => new Set(), ArchivedBadge: () => null }));
vi.mock("./transfer-dialog", () => ({ TransferDialog: (p: { open: boolean }) => (p.open ? <div>EDIT-LINES-DIALOG</div> : null) }));
vi.mock("./lib", async () => ({ ...(await vi.importActual<object>("./lib")), invalidateInventory: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => api.confirm }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { TransferDrawer } = await import("./transfer-drawer");

const stamp = { by_name: "Mona", at: "2026-12-18T07:50:00Z" };
const offer = {
  id: "t44", org_id: "o1", reference: "TR-1044", status: "requested", initiated_by: "source", note: null,
  lines: [{ id: "l1", org_ingredient_id: "i1", ingredient_name: "Chocolate cake", unit: "pcs", qty_sent: 8, qty_requested: 8, qty_received: null, unit_cost: null }],
  source_branch_id: "factory", source_branch_name: "Factory", source_kind: "factory",
  destination_branch_id: "store", destination_branch_name: "Central store", destination_kind: "warehouse",
  created: stamp, requested: stamp,
} as never;

// The store keeper works at the receiving side only.
const open = () =>
  render(<TransferDrawer transfer={offer} onOpenChange={() => {}} onChanged={() => {}} branches={[]} myBranchIds={new Set(["store"])} />);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("an offer on the receiving side", () => {
  it("offers Accept offer and Decline only: no Edit, no Send now", () => {
    open();
    expect(screen.getByRole("button", { name: "Accept offer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decline" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Send now" })).toBeNull();
  });

  it("Accept offer confirms and accepts as it stands: no lines dialog, no dispatch", async () => {
    api.confirm.mockResolvedValue(true);
    api.acceptTransfer.mockResolvedValue({ ...(offer as object), status: "draft", accepted: stamp });
    open();
    await userEvent.click(screen.getByRole("button", { name: "Accept offer" }));
    await waitFor(() => expect(api.acceptTransfer).toHaveBeenCalledWith("t44", {}));
    expect(screen.queryByText("EDIT-LINES-DIALOG")).toBeNull();
    expect(api.dispatchTransfer).not.toHaveBeenCalled();
  });

  it("a declined confirmation accepts nothing", async () => {
    api.confirm.mockResolvedValue(false);
    open();
    await userEvent.click(screen.getByRole("button", { name: "Accept offer" }));
    await waitFor(() => expect(api.confirm).toHaveBeenCalled());
    expect(api.acceptTransfer).not.toHaveBeenCalled();
  });
});
