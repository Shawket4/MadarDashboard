/**
 * The order sheet (payables on): lines with backorder, the approval panel of an
 * order waiting for approval, the history from the server's stamps, and the
 * steps open to this person.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap, type Capability } from "@/generated/capabilities";

let held: Capability[] = [];
let order: Record<string, unknown> = {};
let receipts: unknown[] = [];

vi.mock("@/data/api/generated/api", () => ({
  useGetPurchaseOrder: () => ({ data: order }),
  useListPoReceipts: () => ({ data: receipts }),
  useListBranches: () => ({ data: [{ id: "f1", name: "Main Factory", kind: "factory" }] }),
  listPurchaseOrderAlternatives: vi.fn().mockResolvedValue([]),
  submitPurchaseOrder: vi.fn(),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("./return-dialog", () => ({ ReturnDialog: ({ open }: { open: boolean }) => (open ? <div>return dialog</div> : null) }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PoDetailSheet } = await import("./po-detail-sheet");

const base = {
  id: "po-1", reference: "PO-221", status: "to_approve", supplier_name: "Delta Mills", branch_id: "f1", branch_name: "Main Factory",
  created_at: "2026-12-01T08:00:00Z", updated_at: "2026-12-01T08:00:00Z", submitted_at: "2026-12-02T08:00:00Z", created_by_name: "Omar", submitted_by_name: "Sara",
  total: 250000, approval_line: 100000, is_late: false, expected_at: null,
  lines: [{ id: "l1", ingredient_name: "Flour", org_ingredient_id: "flour", purchase_unit: "sack", quantity_ordered: 10, quantity_received: 4, quantity_returned: 1, quantity_to_replace: 0, line_cost: 250000 }],
};

const mount = (onAction = vi.fn()) => {
  render(<PoDetailSheet poId="po-1" onOpenChange={vi.fn()} onAction={onAction} />);
  return onAction;
};

beforeEach(() => {
  held = [Cap.purchasingOrdersRead, Cap.purchasingOrdersEdit];
  order = { ...base };
  receipts = [];
});

describe("PoDetailSheet", () => {
  it("an approver sees the approval panel with the amount over the line and Approve", async () => {
    held = [...held, Cap.purchasingOrdersApprove];
    const onAction = mount();
    const panel = screen.getByTestId("po-approval-panel");
    expect(within(panel).getByText("Order total")).toBeInTheDocument();
    expect(within(panel).getByText("Your approval line")).toBeInTheDocument();
    expect(within(panel).getByText(/Over your approval line by .* It waits for you\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(onAction).toHaveBeenCalledWith("approve", expect.objectContaining({ id: "po-1" }));
  });

  it("someone who cannot approve is told it waits for an approver, and has no Approve", () => {
    mount();
    expect(screen.getByText(/It waits for an approver\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("lines show Ordered, Received and Backorder", () => {
    mount();
    const row = screen.getByText("Flour").closest("tr") as HTMLElement;
    expect(within(row).getByText(/Returned: 1 sack/)).toBeInTheDocument();
    const cells = within(row).getAllByRole("cell").map((c) => c.textContent);
    expect(cells[1]).toContain("10");
    expect(cells[2]).toContain("4");
    expect(cells[3]).toContain("6");
  });

  it("the history reads the stamps: created, submitted, sent back with its note, a delivery with its note", () => {
    order = { ...base, status: "draft", rejected_at: "2026-12-03T08:00:00Z", reject_note: "Price too high" };
    receipts = [{ id: "r1", is_return: false, received_at: "2026-12-04T08:00:00Z", delivery_note_ref: "DN-5", received_by_name: "Sara" }];
    mount();
    const timeline = screen.getByTestId("po-timeline");
    const items = within(timeline).getAllByRole("listitem").map((li) => li.textContent ?? "");
    expect(items[0]).toContain("Created · Omar");
    expect(items[1]).toContain("Submitted for approval · Sara");
    expect(items[2]).toContain("Sent back");
    expect(items[2]).toContain("Price too high");
    expect(items[3]).toContain("Received · Sara");
    expect(items[3]).toContain("DN-5");
  });

  it("a partly received order offers Close short and New return", async () => {
    order = { ...base, status: "partially_received" };
    const onAction = mount();
    await userEvent.click(screen.getByRole("button", { name: "Close short" }));
    expect(onAction).toHaveBeenCalledWith("close_short", expect.anything());
    await userEvent.click(screen.getByRole("button", { name: "New return" }));
    expect(screen.getByText("return dialog")).toBeInTheDocument();
  });
});
