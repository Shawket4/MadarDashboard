import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Capability } from "@/generated/capabilities";

if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = vi.fn();

let held: Capability[] = [];
let central = true;
const line = (id: string, ref: string, due: string, residual: number) => ({
  installment_id: id, doc_id: ref, ref, supplier_id: "s1", supplier_name: "Delta Mills", branch_name: null, due_date: due, seq: 1, installments_of: 1, amount: residual, residual, scheduled: 0,
});
const due = {
  today: "2026-12-17",
  groups: [{ group: "later", from: null, to: null, cash_needed: 0, lines: [line("i2", "BL-124", "2027-01-01", 2_156_000), line("i1", "BL-118", "2026-12-18", 1_500_000)] }],
};
vi.mock("@/data/api/generated/api", () => ({
  useGetPayablesDue: () => ({ data: due }),
  useListOpenTills: () => ({ data: [] }),
  createSupplierPayment: vi.fn(),
}));
vi.mock("./parts", () => ({
  SupplierPicker: () => <span>Delta Mills</span>,
  BranchTagSelect: () => null,
  useDefaultBranchTag: () => "b1",
  useCentralAllowed: () => central,
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useAuthz: () => real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} }) };
});

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { PaymentDialog } = await import("./payment-dialog");

const renderDialog = () =>
  render(<QueryClientProvider client={new QueryClient()}><PaymentDialog open onOpenChange={vi.fn()} supplierId="s1" /></QueryClientProvider>);

describe("payment dialog", () => {
  beforeEach(() => { held = []; central = true; });

  it("previews the oldest due bill first, and what stays on account", async () => {
    held = ["purchasing.payments.create", "purchasing.payments.post"] as Capability[];
    renderDialog();
    const amount = screen.getByRole("spinbutton", { name: "Amount" });
    await userEvent.type(amount, "10000");
    await userEvent.tab();
    const rows = within(screen.getByTestId("alloc-table")).getAllByRole("row").slice(1);
    // BL-118 (due first) takes 10,000.00 of its 15,000.00; BL-124 nothing.
    expect(rows[0]).toHaveTextContent("BL-118");
    expect(rows[0]).toHaveTextContent("EGP 5,000.00");
    expect(rows[1]).toHaveTextContent("BL-124");
    expect(screen.getByTestId("alloc-note")).toHaveTextContent("Nothing is left on account.");
    // The untouched preview SHOWS the plan in its inputs (walk 7b), not only in "Open after".
    expect(screen.getByRole("spinbutton", { name: "Set against BL-118" })).toHaveValue("10,000.00");
    expect(screen.getByRole("spinbutton", { name: "Set against BL-124" })).toHaveValue("0.00");
    expect(screen.getByRole("button", { name: "Post payment" })).toBeInTheDocument();
  });

  it("an untouched preview sends the intent (oldest due first at posting), not a list", async () => {
    held = ["purchasing.payments.create"] as Capability[];
    const api = await import("@/data/api/generated/api");
    vi.mocked(api.createSupplierPayment).mockClear();
    vi.mocked(api.createSupplierPayment).mockResolvedValueOnce({} as never);
    renderDialog();
    await userEvent.type(screen.getByRole("spinbutton", { name: "Amount" }), "100");
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Record payment" }));
    const body = vi.mocked(api.createSupplierPayment).mock.calls[0]?.[1] as unknown as Record<string, unknown>;
    expect(body.auto_allocate).toBe(true);
    expect(body.allocations).toBeUndefined();
  });

  it("tells a branch-scoped person that central bills count when the payment posts", () => {
    held = ["purchasing.payments.create"] as Capability[];
    central = false;
    renderDialog();
    expect(screen.getByTestId("pay-hidden-central")).toBeInTheDocument();
  });

  it("says a refusal inside the dialog, which stays open to fix it", async () => {
    held = ["purchasing.payments.create", "purchasing.payments.post"] as Capability[];
    const api = await import("@/data/api/generated/api");
    vi.mocked(api.createSupplierPayment).mockRejectedValueOnce(new Error("Pick one of your own branches."));
    renderDialog();
    await userEvent.type(screen.getByRole("spinbutton", { name: "Amount" }), "100");
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Post payment" }));
    expect(await screen.findByTestId("pay-refusal")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post payment" })).toBeInTheDocument();
  });

  it("a branch manager without payments.post sees Record payment and the record-only hint", () => {
    held = ["purchasing.payments.create"] as Capability[];
    renderDialog();
    expect(screen.getByRole("button", { name: "Record payment" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Post payment" })).not.toBeInTheDocument();
    expect(screen.getByText("You can record this payment. The owner or an admin posts it.")).toBeInTheDocument();
  });
});
