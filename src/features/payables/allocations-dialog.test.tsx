import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { linesWithCurrent, liveAllocations, prefillEdits, reallocationPreview, type OpenLine } from "./lib";

const line = (id: string, ref: string, due: string, residual: number) => ({
  installment_id: id, doc_id: ref, ref, supplier_id: "s1", supplier_name: "Delta Mills", branch_name: null, due_date: due, seq: 1, installments_of: 1, amount: residual, residual, scheduled: 0,
});
// PY-44 (10,000.00) is set against BL-118: BL-118 shows 5,000.00 open now.
const due = { today: "2026-12-17", groups: [{ group: "later", from: null, to: null, cash_needed: 0, lines: [line("i1", "BL-118", "2026-12-18", 500_000), line("i2", "BL-124", "2027-01-01", 2_156_000)] }] };
vi.mock("@/data/api/generated/api", () => ({ useGetPayablesDue: () => ({ data: due, isLoading: false }) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { AllocationsDialog } = await import("./allocations-dialog");

const current = [
  { installment_id: "i1", to_ref: "BL-118", amount: 1_000_000, released_on: null },
  { installment_id: "i9", to_ref: "BL-100", amount: 300_000, released_on: "2026-12-10" },
];

describe("change what it is set against", () => {
  it("prefills live allocations only and frees what this payment already holds", () => {
    expect(prefillEdits(current)).toEqual({ i1: 1_000_000 });
    expect(liveAllocations(current)).toHaveLength(1);
    const open: OpenLine[] = [{ installment_id: "i1", doc_id: "d", ref: "BL-118", due_date: "2026-12-18", residual: 500_000 }];
    expect(linesWithCurrent(open, current)[0].residual).toBe(1_500_000);
  });

  it("checks capacity: over the payment is refused, the rest stays on account", () => {
    // BL-118: the 10,000.00 this payment holds (nothing else open); BL-124: 21,560.00 open.
    const open: OpenLine[] = [{ installment_id: "i2", doc_id: "d2", ref: "BL-124", due_date: "2027-01-01", residual: 2_156_000 }];
    const lines = linesWithCurrent(open, [{ installment_id: "i1", to_ref: "BL-118", amount: 1_000_000 }]);
    const ok = reallocationPreview(lines, 1_000_000, { i1: 600_000 });
    expect(ok.over).toBe(false);
    expect(ok.onAccount).toBe(400_000);
    expect(reallocationPreview(lines, 1_000_000, { i1: 1_000_000, i2: 1 }).over).toBe(true);
  });

  it("opens prefilled, with the on-account sentence", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AllocationsDialog open onOpenChange={vi.fn()} title="PY-44" supplierId="s1" capacity={1_200_000} current={current} save={vi.fn()} />
      </QueryClientProvider>,
    );
    const rows = within(screen.getByTestId("alloc-table")).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("BL-118");
    expect(rows[0]).toHaveTextContent("EGP 15,000.00"); // 5,000 open + 10,000 this payment holds
    expect(screen.getByTestId("alloc-note")).toHaveTextContent("EGP 2,000.00 stays on account.");
  });
});
