/** The transfer drawer opens from the same side as the order and till sheets: left in Arabic, right in English. */
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/data/api/generated/api", () => ({
  cancelStockTransfer: vi.fn(),
  declineTransfer: vi.fn(),
  dispatchTransfer: vi.fn(),
  receiveTransfer: vi.fn(),
  closeTransfer: vi.fn(),
  resolveTransferDifference: vi.fn(),
  useGetInventorySettings: () => ({ data: undefined }),
}));
vi.mock("@/data/authz/use-authz", () => ({ useAuthzAt: () => ({ can: () => false }) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("./archive", () => ({ useArchivedIngredientIds: () => new Set(), ArchivedBadge: () => null }));
vi.mock("./transfer-dialog", () => ({ TransferDialog: () => null }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));

const i18n = (await import("@/i18n")).default;
const { TransferDrawer } = await import("./transfer-drawer");

const stamp = { by_name: "Mona", at: "2026-12-01T10:00:00Z" };
const transfer = {
  id: "t1", org_id: "o1", reference: "TR-1", status: "requested", lines: [], note: null,
  source_branch_id: "b1", source_branch_name: "Maadi", source_kind: "branch",
  destination_branch_id: "b2", destination_branch_name: "Zamalek", destination_kind: "branch",
  created: stamp,
} as never;

const open = () =>
  render(<TransferDrawer transfer={transfer} onOpenChange={() => {}} onChanged={() => {}} branches={[]} myBranchIds={new Set()} />);

describe("TransferDrawer side", () => {
  // The drawer is still mounted here (cleanup runs after this hook): the language change re-renders it.
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("English: right", async () => {
    await i18n.changeLanguage("en");
    open();
    expect(document.querySelector("[data-slot=sheet-content]")!.className).toContain("right-0");
  });

  it("Arabic: left, like the order and till sheets", async () => {
    await i18n.changeLanguage("ar");
    open();
    const cls = document.querySelector("[data-slot=sheet-content]")!.className;
    expect(cls).toContain("left-0");
    expect(cls).not.toContain("right-0");
  });
});

describe("TransferDrawer v2 words", () => {
  const proposal = { ...(transfer as object), id: "t2", initiated_by: "source" } as never;
  it("a source-initiated request reads Proposed", async () => {
    await i18n.changeLanguage("en");
    render(<TransferDrawer transfer={proposal} onOpenChange={() => {}} onChanged={() => {}} branches={[]} myBranchIds={new Set()} />);
    expect(document.body.textContent).toContain("Proposed");
  });
  it("a dispatched transfer with a receipt shows Part received", async () => {
    await i18n.changeLanguage("en");
    const part = { ...(transfer as object), status: "dispatched", receipts: [{ at: "2026-12-01T11:00:00Z", by_name: "Sara", lines: [] }] } as never;
    render(<TransferDrawer transfer={part} onOpenChange={() => {}} onChanged={() => {}} branches={[]} myBranchIds={new Set()} />);
    expect(document.body.textContent).toContain("Part received");
  });
});
