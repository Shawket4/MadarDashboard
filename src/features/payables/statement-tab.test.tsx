import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/data/api/generated/api", () => ({ useGetSupplierStatement: vi.fn(), renderPdf: vi.fn() }));
vi.mock("./parts", () => ({ SupplierPicker: () => null, useBranchOptions: () => ({ options: [] }) }));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => undefined }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { StatementTable } = await import("./statement-tab");

// Delta Mills: opening 4,000.00, BL-118 (15,000) and BL-124 (21,560) bills, PY-44 10,000.00 paid.
const statement = {
  supplier_id: "s", supplier_name: "Delta Mills", supplier_tax_id: null, from: "2026-12-01", to: "2026-12-31", branch_id: null,
  opening_balance: 400_000, total_debit: 1_000_000, total_credit: 3_656_000, closing_balance: 3_056_000,
  lines: [
    { date: "2026-12-04", kind: "bill", ref: "BL-118", supplier_number: "5531", purchase_orders: [], delivered_to: ["Factory"], debit: 0, credit: 1_500_000, balance: 1_900_000 },
    { date: "2026-12-17", kind: "payment", ref: "PY-44", supplier_number: null, purchase_orders: [], delivered_to: [], method: "safe_cash", debit: 1_000_000, credit: 0, balance: 900_000 },
    { date: "2026-12-17", kind: "bill", ref: "BL-124", supplier_number: "5610", purchase_orders: [], delivered_to: ["Factory"], debit: 0, credit: 2_156_000, balance: 3_056_000 },
  ],
};

describe("statement table", () => {
  it("shows the totals row and the formula from the figures", () => {
    render(<StatementTable s={statement as never} />);
    const totals = within(screen.getByTestId("statement-totals"));
    expect(totals.getByText("EGP 10,000.00")).toBeInTheDocument();
    expect(totals.getByText("EGP 36,560.00")).toBeInTheDocument();
    expect(totals.getByText("EGP 30,560.00")).toBeInTheDocument();
    expect(screen.getByTestId("statement-formula").textContent).toContain(
      "Closing balance = opening + credits − debits: EGP 4,000.00 + EGP 36,560.00 − EGP 10,000.00 = EGP 30,560.00.",
    );
    expect(screen.getByText(/BL-118 · Bill · invoice 5531/)).toBeInTheDocument();
  });
});
