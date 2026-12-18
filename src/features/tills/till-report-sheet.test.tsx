import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TillReconciliationLine, TillReport } from "./api";
import { till } from "./fixtures.test-util";

let report: Partial<TillReport> | undefined;
vi.mock("./api", () => ({
  useTillReport: () => ({ data: report, isLoading: false, isError: false, refetch: vi.fn() }),
  useTillSummary: () => ({ data: undefined }),
}));
vi.mock("./till-spot-views", () => ({ TillSpotViews: () => null }));
vi.mock("./till-deductions", () => ({ TillDeductions: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { ReconciliationTable } = await import("./reconciliation-table");
const { TillReportSheet } = await import("./till-report-sheet");

const line = (over: Partial<TillReconciliationLine>): TillReconciliationLine => ({
  method: "cash",
  is_cash: true,
  system_total: 10_000,
  current_system_total: 10_000,
  order_count: 3,
  status: "checked",
  reconciled_at: "2026-09-13T15:00:00Z",
  changed_after_close: false,
  ...over,
});

describe("ReconciliationTable", () => {
  it("renders nothing for pre-rework tills", () => {
    const { container } = render(<ReconciliationTable lines={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists each method with status, declared amount, note and late changes", () => {
    render(
      <ReconciliationTable
        lines={[
          line({}),
          line({ method: "CIB counter", is_cash: false, status: "disagreed", declared_amount: 9_000, note: "slip missing", current_system_total: 12_000, changed_after_close: true }),
          line({ method: "Wallet", is_cash: false, status: "unreviewed" }),
        ]}
      />,
    );
    const rows = screen.getAllByTestId("reconciliation-line");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText("slip missing")).toBeInTheDocument();
    expect(within(rows[1]).getByText(/Doesn't match|غير مطابق/)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/Changed after close|تغيّر بعد الإغلاق/)).toBeInTheDocument();
    expect(within(rows[2]).getByText(/Not reviewed|لم تتم المراجعة/)).toBeInTheDocument();
  });
});

const figures = {
  till: till(),
  payment_summary: [{ payment_method: "cash", is_cash: true, order_count: 3, total: 30_000 }],
  reconciliation: [],
  cash_movements: [],
  cash_movements_in: 0,
  cash_movements_out: 0,
  net_payments: 30_000,
  total_payments: 30_000,
  total_tips: 0,
  voided_amount: 0,
} as unknown as TillReport;

describe("TillReportSheet — By person (TELLER_PICK)", () => {
  it("shows the section when the report carries by_person", () => {
    report = {
      ...figures,
      by_person: [
        { person_id: "u-karim", name: "Karim Saleh", order_count: 2, total: 20_000, tips: 0 },
        { person_id: "u1", name: "Mona Adel", order_count: 1, total: 10_000, tips: 0 },
      ],
    };
    render(<TillReportSheet tillId="t1" open onOpenChange={() => {}} />);
    expect(screen.getByRole("heading", { name: "By person" })).toBeInTheDocument();
    expect(screen.getAllByTestId("till-person-line")).toHaveLength(2);
  });

  it("has no section, and no empty header, when the key is absent (nobody was picked)", () => {
    report = { ...figures };
    render(<TillReportSheet tillId="t1" open onOpenChange={() => {}} />);
    expect(screen.getByText("Payment summary")).toBeInTheDocument();
    expect(screen.queryByText("By person")).not.toBeInTheDocument();
    expect(screen.queryByTestId("till-person-line")).not.toBeInTheDocument();
  });
});

describe("TillReportSheet — drawer opened with no sale", () => {
  it("lists each press from the report", () => {
    report = {
      ...figures,
      drawer_opens: [
        { id: "d1", opened_by: "u1", opened_by_name: "Mona Adel", opened_at: "2026-12-11T09:00:00Z", device_id: "dev-1", device_code: "T1" },
        { id: "d2", opened_by: "u2", opened_by_name: null, opened_at: "2026-12-11T10:00:00Z", device_id: null, device_code: null },
      ],
    };
    render(<TillReportSheet tillId="t1" open onOpenChange={() => {}} />);
    const section = screen.getByTestId("till-drawer-opens");
    expect(within(section).getByRole("heading")).toHaveTextContent("Drawer opened with no sale");
    const rows = within(section).getAllByTestId("drawer-open-row");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Mona Adel");
    expect(within(rows[0]).getByTestId("drawer-open-device")).toHaveTextContent("T1");
    expect(rows[1]).toHaveTextContent("Someone");
    expect(within(rows[1]).queryByTestId("drawer-open-device")).toBeNull();
  });

  it("has no section when nobody opened the drawer, or the server sends none", () => {
    for (const drawer_opens of [[], undefined]) {
      report = { ...figures, drawer_opens };
      const { unmount } = render(<TillReportSheet tillId="t1" open onOpenChange={() => {}} />);
      expect(screen.getByText("Payment summary")).toBeInTheDocument();
      expect(screen.queryByTestId("till-drawer-opens")).not.toBeInTheDocument();
      unmount();
    }
  });
});

describe("TillReportSheet — what each pay-out was for", () => {
  it("names a pay-out's type and item, Unspecified when it has none; pay-ins, drops and corrections as before", () => {
    const at = "2026-12-12T10:00:00Z";
    report = {
      ...figures,
      cash_movements: [
        { id: "m1", kind: "pay_in", amount: 50_000, created_at: at, moved_by_name: "Mona Adel", note: "Float top-up" },
        { id: "m2", kind: "pay_out", amount: -8_000, created_at: at, moved_by_name: "Karim Saleh", note: "Milk run", payout_type: "stock_purchase", payout_item_id: "ing_milk", payout_item_name: "Full-cream milk" },
        { id: "m3", kind: "pay_out", amount: -2_000, created_at: at, moved_by_name: "Karim Saleh", note: "Ice", payout_type: null },
        { id: "m4", kind: "pay_out", amount: -1_500, created_at: at, moved_by_name: "Karim Saleh", note: "Rent share", payout_type: "owner_withdrawal" },
        { id: "m5", kind: "safe_drop", amount: -100_000, created_at: at, moved_by_name: "Mona Adel", note: "To the safe" },
        { id: "m6", kind: "correction", amount: 1_500, created_at: at, moved_by_name: "Mona Adel", note: "Undo rent share", corrects_id: "m4", corrects_kind: "pay_out" },
      ],
    };
    render(<TillReportSheet tillId="t1" open onOpenChange={() => {}} />);
    const meta = (note: string) => screen.getByText(note).nextElementSibling?.textContent ?? "";
    expect(meta("Milk run")).toMatch(/^Stock purchase · Full-cream milk · Karim Saleh · /);
    expect(meta("Ice")).toMatch(/^Unspecified · Karim Saleh · /);
    expect(meta("Rent share")).toMatch(/^Owner withdrawal · Karim Saleh · /);
    expect(meta("Float top-up")).toMatch(/^Mona Adel · /);
    expect(meta("To the safe")).toMatch(/^Mona Adel · /);
    expect(meta("Undo rent share")).toMatch(/^Mona Adel · /);
  });
});
