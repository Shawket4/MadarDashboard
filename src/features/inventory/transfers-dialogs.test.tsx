/** Transfers v2 dialogs: dispatch, receive, settle, new-transfer under request_accept, settings section. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  dispatchTransfer: vi.fn(),
  receiveTransfer: vi.fn(),
  resolveTransferDifference: vi.fn(),
  createTransfer: vi.fn(),
  updateTransfer: vi.fn(),
  acceptTransfer: vi.fn(),
  updateInventorySettings: vi.fn(),
  settings: { transfer_rule: "open", transfer_partial_receive: false } as Record<string, unknown>,
}));

vi.mock("@/data/api/generated/api", () => ({
  dispatchTransfer: api.dispatchTransfer,
  receiveTransfer: api.receiveTransfer,
  resolveTransferDifference: api.resolveTransferDifference,
  createTransfer: api.createTransfer,
  updateTransfer: api.updateTransfer,
  acceptTransfer: api.acceptTransfer,
  updateInventorySettings: api.updateInventorySettings,
  useGetInventorySettings: () => ({ data: api.settings }),
  useTransferLocations: () => ({ data: [{ id: "wh", name: "Central" }, { id: "shop", name: "Zamalek" }] }),
  useListBranchStock: () => ({ data: [{ org_ingredient_id: "i1", ingredient_name: "Cake", unit: "pcs", on_hand: 14, category_name: "x" }], isLoading: false }),
  useListCatalog: () => ({ data: [{ id: "i1", name: "Cake", unit: "pcs", category_name: "x" }] }),
}));
vi.mock("@/data/authz/use-authz", () => ({ useAuthzAt: () => ({ can: () => true, ready: true }) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("./archive", () => ({ useArchivedIngredientIds: () => new Set(), ArchivedBadge: () => null, isPickable: () => true }));
vi.mock("./lib", async () => ({ ...(await vi.importActual<object>("./lib")), invalidateInventory: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/components/ui/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { TransferDispatchDialog } = await import("./transfer-dispatch-dialog");
const { TransferReceiveDialog } = await import("./transfer-receive-dialog");
const { TransferSettleDialog } = await import("./transfer-settle-dialog");
const { TransferDialog } = await import("./transfer-dialog");
const { TransferSettingsSection } = await import("./transfer-settings-section");

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const stamp = { by_name: "Mona", at: "2026-12-18T08:00:00Z" };
const line = (over: object = {}) => ({
  id: "l1", org_ingredient_id: "i1", ingredient_name: "Cake", unit: "pcs", qty_sent: 12, qty_requested: 12, qty_received: null, unit_cost: 6667, source_on_hand: 14, ...over,
});
const draft = (lines = [line()]) => ({
  id: "t1", reference: "TR-1042", status: "draft", lines, created: stamp, value: 80004,
  source_branch_id: "wh", source_branch_name: "Central", source_kind: "warehouse",
  destination_branch_id: "shop", destination_branch_name: "Zamalek", destination_kind: "branch",
}) as never;

beforeEach(() => {
  vi.clearAllMocks();
  api.settings = { transfer_rule: "open", transfer_partial_receive: false };
});

describe("TransferDispatchDialog", () => {
  it("a plain send has no body (today's call)", async () => {
    api.dispatchTransfer.mockResolvedValue(draft());
    wrap(<TransferDispatchDialog transfer={draft()} onClose={vi.fn()} onDone={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Send now" }));
    await waitFor(() => expect(api.dispatchTransfer).toHaveBeenCalledWith("t1"));
  });

  it("refuses more than accepted", async () => {
    wrap(<TransferDispatchDialog transfer={draft()} onClose={vi.fn()} onDone={vi.fn()} />);
    const input = screen.getByRole("spinbutton", { name: "Sent" });
    await userEvent.clear(input);
    await userEvent.type(input, "13");
    expect(screen.getByRole("button", { name: "Send now" })).toBeDisabled();
    expect(screen.getByText("You can't send more than was accepted.")).toBeInTheDocument();
  });

  it("less needs a note, then sends the lines", async () => {
    api.dispatchTransfer.mockResolvedValue(draft());
    wrap(<TransferDispatchDialog transfer={draft()} onClose={vi.fn()} onDone={vi.fn()} />);
    const input = screen.getByRole("spinbutton", { name: "Sent" });
    await userEvent.clear(input);
    await userEvent.type(input, "10");
    expect(screen.getByRole("button", { name: "Send now" })).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText("Why are you sending less? (required)"), "box broken");
    await userEvent.click(screen.getByRole("button", { name: "Send now" }));
    await waitFor(() => expect(api.dispatchTransfer).toHaveBeenCalledWith("t1", { lines: [{ line_id: "l1", qty: 10, note: "box broken" }] }));
  });
});

describe("TransferReceiveDialog", () => {
  const sent = () => draft() && ({ ...(draft() as object), status: "dispatched" }) as never;

  it("no keep-in-transit switch when partial receipts are off", () => {
    wrap(<TransferReceiveDialog transfer={sent()} partialReceive={false} onClose={vi.fn()} onDone={vi.fn()} />);
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("with partial receipts on, the switch sends close:false and a client_ref", async () => {
    api.receiveTransfer.mockResolvedValue(sent());
    wrap(<TransferReceiveDialog transfer={sent()} partialReceive onClose={vi.fn()} onDone={vi.fn()} />);
    await userEvent.click(screen.getByRole("switch"));
    const input = screen.getByRole("spinbutton", { name: "Received" });
    await userEvent.clear(input);
    await userEvent.type(input, "11");
    await userEvent.click(screen.getByRole("button", { name: /^Receive / }));
    await waitFor(() => expect(api.receiveTransfer).toHaveBeenCalled());
    const body = api.receiveTransfer.mock.calls[0][1];
    expect(body.close).toBe(false);
    expect(typeof body.client_ref).toBe("string");
    expect(body.lines).toEqual([{ line_id: "l1", qty_received: 11, note: null }]);
  });

  it("without the switch on, close is not sent (server default = close)", async () => {
    api.receiveTransfer.mockResolvedValue(sent());
    wrap(<TransferReceiveDialog transfer={sent()} partialReceive onClose={vi.fn()} onDone={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /^Receive / }));
    await waitFor(() => expect(api.receiveTransfer).toHaveBeenCalled());
    expect(api.receiveTransfer.mock.calls[0][1]).not.toHaveProperty("close");
  });
});

describe("TransferSettleDialog", () => {
  const diff = (over: object = {}) => ({
    id: "d1", transfer_id: "t1", reference: "TR-1042", line_id: "l1", org_ingredient_id: "i1", ingredient_name: "Cake", unit: "pcs",
    source_branch_name: "Central", destination_branch_name: "Zamalek", closed_at: "2026-12-18T14:00:00Z",
    qty_sent: 12, qty_received: 11, difference: -1, value: -6667, state: "open", ...over,
  }) as never;

  it("a short line offers only the short options", () => {
    wrap(<TransferSettleDialog difference={diff()} onClose={vi.fn()} />);
    expect(screen.getByText("Lost on the way")).toBeInTheDocument();
    expect(screen.getByText("Send it again")).toBeInTheDocument();
    expect(screen.queryByText("Keep, flagged")).toBeNull();
    expect(screen.queryByText("Sender's count")).toBeNull();
  });

  it("an over line offers the over options", () => {
    wrap(<TransferSettleDialog difference={diff({ difference: 3, qty_received: 15, value: 20001 })} onClose={vi.fn()} />);
    expect(screen.getByText("Sender's count")).toBeInTheDocument();
    expect(screen.queryByText("Lost on the way")).toBeNull();
  });

  it("Lost needs a charged_to", async () => {
    api.resolveTransferDifference.mockResolvedValue(diff());
    wrap(<TransferSettleDialog difference={diff()} onClose={vi.fn()} />);
    await userEvent.click(screen.getByText("Lost on the way"));
    const go = screen.getByRole("button", { name: "Settle difference" });
    expect(go).toBeDisabled();
    await userEvent.click(screen.getByLabelText("Driver"));
    expect(go).toBeEnabled();
    await userEvent.click(go);
    await waitFor(() => expect(api.resolveTransferDifference).toHaveBeenCalledWith("l1", { resolution: "loss", charged_to: "carrier", note: null }));
  });
});

describe("TransferDialog under the rules", () => {
  const open = () =>
    wrap(<TransferDialog open onOpenChange={vi.fn()} branches={[{ id: "wh", name: "Central" }] as never} myBranchIds={new Set(["wh"])} defaultSourceId="wh" defaultDestinationId="shop" prefillLines={[{ org_ingredient_id: "i1", quantity: 5 }]} />);

  it("open rule: unchanged, with the quick transfer", () => {
    open();
    expect(screen.getByText("Send stock")).toBeInTheDocument();
    expect(screen.getByText("It's already there: record it as received")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeInTheDocument();
  });

  it("request_accept: Offer/Request, no quick transfer, sends propose:true", async () => {
    api.settings = { transfer_rule: "request_accept" };
    api.createTransfer.mockResolvedValue({ ...(draft() as object), status: "requested", initiated_by: "source", lines: [] });
    open();
    expect(screen.getByText("Offer stock", { selector: "button *, button" })).toBeInTheDocument();
    expect(screen.getByText("Request stock")).toBeInTheDocument();
    expect(screen.queryByText("It's already there: record it as received")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Send offer" }));
    await waitFor(() => expect(api.createTransfer).toHaveBeenCalled());
    expect(api.createTransfer.mock.calls[0][0]).toMatchObject({ propose: true, request: false });
  });
});

describe("TransferSettingsSection", () => {
  it("sends only the changed fields plus the current variance pct", async () => {
    api.updateInventorySettings.mockResolvedValue({});
    wrap(<TransferSettingsSection orgId="org-1" settings={{ stocktake_variance_threshold_pct: 5, transfer_rule: "open", transfer_overdue_hours: 24, transfer_pricing: "cost", transfer_markup_bp: 0, transfer_location_markups: [] } as never} />);
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: "Request and accept" }));
    await userEvent.click(save);
    await waitFor(() => expect(api.updateInventorySettings).toHaveBeenCalledWith("org-1", { stocktake_variance_threshold_pct: 5, transfer_rule: "request_accept" }));
  });
});
