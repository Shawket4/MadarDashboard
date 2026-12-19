import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/data/api/generated/api", () => ({
  useGetAccountingSettings: vi.fn(), useListAccounts: vi.fn(), useReportTrialBalance: vi.fn(), useReportProfitLoss: vi.fn(),
  useReportBalanceSheet: vi.fn(), useReportVatSummary: vi.fn(),
}));
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => undefined }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/data/scope/use-scope", () => ({ useScope: () => ({ branchId: null }) }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { fmtMoney } = await import("@/lib/format");
const { TrialBalanceTable } = await import("./trial-balance-tab");
const { ProfitLossTable } = await import("./profit-loss-tab");
const { BalanceSheetTable } = await import("./balance-sheet-tab");
const { totalsBalance } = await import("../lib");

const tbRow = (id: string, code: string, name: string, type: string, od: number, oc: number, pd: number, pc: number, cd: number, cc: number) => ({
  account_id: id, code, name, type, subtype: "cash", opening_debit: od, opening_credit: oc, period_debit: pd, period_credit: pc, closing_debit: cd, closing_credit: cc,
});
const tb = {
  from: "2026-01-01", to: "2026-12-31", branch_id: null, posted_through: "2026-12-18",
  rows: [
    tbRow("a", "1010", "Cash in safe", "asset", 0, 0, 500_000, 120_000, 380_000, 0),
    tbRow("b", "4010", "Sales", "income", 0, 0, 0, 380_000, 0, 380_000),
  ],
  totals: { opening_debit: 0, opening_credit: 0, period_debit: 500_000, period_credit: 500_000, closing_debit: 380_000, closing_credit: 380_000 },
};

describe("trial balance", () => {
  it("shows the server's totals, grouped by account type, and a quiet Balanced check", () => {
    render(<TrialBalanceTable tb={tb as never} />);
    expect(screen.getAllByTestId("tb-row")).toHaveLength(2);
    const totals = within(screen.getByTestId("tb-totals"));
    expect(totals.getAllByText("EGP 5,000.00")).toHaveLength(2);
    expect(totals.getAllByText("EGP 3,800.00")).toHaveLength(2);
    expect(screen.getByTestId("tb-balanced")).toHaveTextContent("Balanced");
    expect(screen.getByTestId("tb-balanced")).not.toHaveAttribute("role", "alert");
    expect(screen.getByText("Assets")).toBeInTheDocument();
  });

  it("warns when the server's own totals disagree", () => {
    const bad = { ...tb, totals: { ...tb.totals, closing_credit: 1 } };
    expect(totalsBalance(bad as never)).toBe(false);
    render(<TrialBalanceTable tb={bad as never} />);
    expect(screen.getByTestId("tb-balanced")).toHaveAttribute("role", "alert");
  });
});

const section = (key: string, total: number, rows: { id: string; code: string; name: string; amount: number }[]) => ({
  key, total, rows: rows.map((r) => ({ account_id: r.id, code: r.code, name: r.name, amount: r.amount })),
});
// A loss month: the server says -1,200.00 and the page shows exactly that.
const pl = {
  from: "2026-12-01", to: "2026-12-31", branch_id: null, posted_through: "2026-12-18",
  sections: [
    section("revenue", 1_000_000, [{ id: "r1", code: "4010", name: "Sales", amount: 1_000_000 }]),
    section("cost_of_sales", 700_000, [{ id: "c1", code: "5010", name: "Cost of goods sold", amount: 700_000 }]),
    section("operating_expenses", 420_000, [{ id: "o1", code: "6010", name: "Rent", amount: 420_000 }]),
  ],
  net_sales: 1_000_000, gross_profit: 300_000, operating_profit: -120_000, net_profit: -120_000,
};

describe("profit and loss", () => {
  it("shows the server's figures and a negative net profit as sent", () => {
    render(<ProfitLossTable pl={pl as never} />);
    expect(within(screen.getByTestId("pl-net_profit")).getByText(fmtMoney(-120_000))).toBeInTheDocument();
    expect(within(screen.getByTestId("pl-gross_profit")).getByText("EGP 3,000.00")).toBeInTheDocument();
    expect(within(screen.getByTestId("pl-total-revenue")).getByText("EGP 10,000.00")).toBeInTheDocument();
    // Sections read in the P&L's order: revenue, cost of sales, gross profit, expenses, operating profit, net profit.
    const order = screen.getAllByRole("row").map((r) => r.textContent ?? "");
    expect(order.findIndex((t) => t.startsWith("Gross profit"))).toBeGreaterThan(order.findIndex((t) => t.startsWith("Cost of sales")));
    expect(order.findIndex((t) => t.startsWith("Net profit"))).toBeGreaterThan(order.findIndex((t) => t.startsWith("Operating profit")));
  });

  it("adds the comparison column only when the report carries one", () => {
    const withCompare = { ...pl, compare_from: "2025-12-01", compare_to: "2025-12-31", compare_net_profit: 50_000,
      sections: pl.sections.map((s) => ({ ...s, compare_total: 1 })) };
    render(<ProfitLossTable pl={withCompare as never} />);
    expect(screen.getByText("Comparison")).toBeInTheDocument();
    expect(within(screen.getByTestId("pl-net_profit")).getByText("EGP 500.00")).toBeInTheDocument();
  });
});

const bs = {
  as_of: "2026-12-18", branch_id: null, posted_through: "2026-12-18",
  assets: [{ account_id: "a", code: "1010", name: "Cash in safe", amount: 900_000 }], total_assets: 900_000,
  liabilities: [{ account_id: "l", code: "2010", name: "Suppliers", amount: 400_000 }], total_liabilities: 400_000,
  equity: [{ account_id: "e", code: "3010", name: "Owner's equity", amount: 300_000 }],
  current_year_earnings: 150_000, prior_years_earnings: 50_000, total_equity: 500_000, total_liabilities_and_equity: 900_000, balanced: true,
};

describe("balance sheet", () => {
  it("shows both earnings lines inside equity and the balanced check", () => {
    render(<BalanceSheetTable bs={bs as never} />);
    expect(within(screen.getByTestId("bs-current-earnings")).getByText("EGP 1,500.00")).toBeInTheDocument();
    expect(within(screen.getByTestId("bs-prior-earnings")).getByText("EGP 500.00")).toBeInTheDocument();
    expect(within(screen.getByTestId("bs-total-le")).getByText("EGP 9,000.00")).toBeInTheDocument();
    expect(screen.getByTestId("bs-balanced")).toHaveTextContent("Balanced");
  });

  it("reads in Arabic, right to left, with the Arabic words", async () => {
    i18n.addResourceBundle("ar", "translation", {
      accounting: {
        common: { total: "الإجمالي", account: "الحساب" },
        statements: { amount: "المبلغ", balanced: "متوازنة" },
        bs: {
          assets: "الأصول", liabilities: "الخصوم", equity: "حقوق الملكية", totalAssets: "إجمالي الأصول", totalLiabilities: "إجمالي الخصوم",
          totalEquity: "إجمالي حقوق الملكية", currentYearEarnings: "أرباح السنة الحالية", priorYearsEarnings: "أرباح السنوات السابقة",
          totalLiabilitiesAndEquity: "إجمالي الخصوم وحقوق الملكية",
        },
      },
    }, true, true);
    await i18n.changeLanguage("ar");
    try {
      render(<BalanceSheetTable bs={bs as never} />);
      expect(i18n.dir()).toBe("rtl");
      expect(screen.getByText("أرباح السنة الحالية")).toBeInTheDocument();
      expect(screen.getByText("أرباح السنوات السابقة")).toBeInTheDocument();
      expect(screen.getByText("إجمالي الأصول")).toBeInTheDocument();
      expect(screen.getByTestId("bs-balanced")).toHaveTextContent("متوازنة");
    } finally {
      await i18n.changeLanguage("en");
    }
  });
});
