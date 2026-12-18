/**
 * Reports › Pay-outs: what the page asks the API for, the totals per type
 * (Unspecified as its own, a newer server's word as its own) with the change
 * from the previous period, the period size the range opens on, the trend,
 * where the cash went, the list's filters and its corrected rows, and the
 * export: when it is offered, every pay-out read a page at a time (the list on
 * screen refused or not), no file when a page fails, its sheets and columns.
 */
import { AxiosError, type AxiosResponse } from "axios";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { cloneElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_PAYOUT_ROWS, MOCK_PAYOUTS_REPORT } from "@/data/api/mock/data";
import type { PayoutRow, PayoutsReport } from "@/data/api/generated/models";
import { setExportFormat } from "@/lib/export-format";
import { fmtMoney } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { openExportPanel } from "@/test/export-panel";
import { urlSearch } from "@/test/url-search-mock";

// Same as the shared `exportVia`, but Download is pressed inside an awaited act: the table queues a page reset as a
// microtask when the press re-renders it, and that update has to land inside the act scope.
const exportVia = async ({ format, file, sheet }: { format?: string; file?: string; sheet?: string } = {}) => {
  const panel = await openExportPanel();
  const choose = (group: string, name: string) =>
    fireEvent.click(within(within(panel).getByRole("radiogroup", { name: group })).getByRole("radio", { name }));
  if (file) choose("File", file);
  if (format) choose("Format", format);
  if (sheet) choose("Sheet", sheet);
  await act(async () => {
    fireEvent.click(within(panel).getByRole("button", { name: /^Download/ }));
  });
};

// jsdom has no layout: ResponsiveContainer would measure 0x0 and recharts warns. Give the chart a fixed size.
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 800, height: 400 }),
  };
});

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import("@/test/url-search-mock")).routerMock(),
}));

globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// Cairo is UTC+3 in September: the 1st to the 30th, local.
const SEPTEMBER = { from: "2026-08-31T21:00:00Z", to: "2026-09-30T20:59:59Z" };

type Result<T> = { data?: T; isLoading: boolean; isError: boolean; error: unknown; refetch: () => void };
let held: string[] = [];
let scopeBranch: string | null = null;
let range = SEPTEMBER;
let report: Result<PayoutsReport>;
let list: Result<PayoutRow[]>;
const reportCalls: { branch: string; params: Record<string, unknown>; enabled: boolean | undefined }[] = [];
const listCalls: { branch: string; params: Record<string, unknown>; enabled: boolean | undefined }[] = [];
/** The export's page reads: what each asked for. */
const pageCalls: { branch: string; params: Record<string, unknown>; headers: unknown }[] = [];
/** Every pay-out the export's pages are cut from (newest first). */
let everyRow: PayoutRow[] = MOCK_PAYOUT_ROWS;
/** A page read that fails, by its offset. */
let failAt: number | null = null;
const exportFile = vi.fn();

vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return {
    ...real,
    useAuthz: () =>
      real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held as never, ask_manager: [], limits: {} }),
  };
});
vi.mock("@/hooks/use-export-logo", () => ({ useExportLogo: () => undefined }));
vi.mock("@/data/scope/use-scope", () => ({
  useScope: () => ({
    branchId: scopeBranch,
    scopeBranchId: scopeBranch ?? "00000000-0000-0000-0000-000000000000",
    from: range.from,
    to: range.to,
  }),
}));
vi.mock("@/lib/excel", async () => {
  const real = await vi.importActual<typeof import("@/lib/excel")>("@/lib/excel");
  return { ...real, exportFile: (...a: unknown[]) => exportFile(...a) };
});
vi.mock("@/data/api/generated/api", () => ({
  useBranchPayouts: (branch: string, params: Record<string, unknown>, opts?: { query?: { enabled?: boolean } }) => {
    reportCalls.push({ branch, params, enabled: opts?.query?.enabled });
    return report;
  },
  useBranchPayoutRows: (branch: string, params: Record<string, unknown>, opts?: { query?: { enabled?: boolean } }) => {
    listCalls.push({ branch, params, enabled: opts?.query?.enabled });
    return list;
  },
  branchPayoutRows: async (branch: string, params: { limit?: number; offset?: number } & Record<string, unknown>, options?: { headers?: unknown }) => {
    pageCalls.push({ branch, params, headers: options?.headers });
    const offset = params.offset ?? 0;
    if (failAt === offset) throw new AxiosError("x", "ERR", undefined, undefined, { status: 500, data: { error: "Server down" } } as AxiosResponse);
    // The server's clamp.
    return everyRow.slice(offset, offset + Math.min(params.limit ?? 2000, 2000));
  },
}));

const i18n = (await import("@/i18n")).default;
const { PayoutsPage } = await import("./payouts-page");

const loaded = <T,>(data: T): Result<T> => ({ data, isLoading: false, isError: false, error: null, refetch: vi.fn() });
const loading = <T,>(): Result<T> => ({ data: undefined, isLoading: true, isError: false, error: null, refetch: vi.fn() });
const http = (status: number) => new AxiosError("x", "ERR", undefined, undefined, { status, data: {} } as AxiosResponse);
const failedWith = <T,>(status: number): Result<T> => ({ data: undefined, isLoading: false, isError: true, error: http(status), refetch: vi.fn() });
/** The tile whose label is `label`. */
const tile = (label: string) =>
  screen.getAllByText(label).map((el) => el.closest<HTMLElement>('[data-slot="card"]')).find((c) => c && within(c).queryByText(/^\d+ pay-outs?$/))!;
/** Every tile's label, in order. */
const tileLabels = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot="card"]')]
    .filter((c) => within(c).queryByText(/^\d+ pay-outs?$/))
    .map((c) => c.querySelector("p > span.truncate")?.textContent ?? "");
/** The list's table: the one with a Note column. */
const listTable = () => screen.getAllByRole("table").find((t) => within(t).queryByRole("columnheader", { name: /Note/ }))!;
const listRows = () => within(listTable()).getAllByRole("row").slice(1);
const exportButton = () => screen.getByRole("button", { name: /Export/ });

type Sheet = { name: string; subtitle?: string; rows: unknown[]; columns: { header: string; accessor: (r: unknown) => unknown; type: string; total?: boolean }[]; totals?: boolean };
const sheetsOf = (call = 0) => (exportFile.mock.calls[call][0] as { sheets: Sheet[] }).sheets;
const values = (s: Sheet, r: unknown) => s.columns.map((c) => c.accessor(r));

/** `n` pay-outs, newest first, alternating expense / stock purchase. */
const manyRows = (n: number): PayoutRow[] =>
  Array.from({ length: n }, (_, i) => ({
    ...MOCK_PAYOUT_ROWS[1],
    id: `po_many_${i}`,
    payout_type: i % 2 === 0 ? "expense" : "stock_purchase",
    note: `Row ${i}`,
    amount: 100,
  }));

beforeEach(async () => {
  await act(async () => {
    await i18n.changeLanguage("en");
  });
  setExportFormat("xlsx");
  held = ["till.read", "till.read.branch"];
  scopeBranch = null;
  range = SEPTEMBER;
  report = loaded(MOCK_PAYOUTS_REPORT("day"));
  list = loaded(MOCK_PAYOUT_ROWS);
  everyRow = MOCK_PAYOUT_ROWS;
  failAt = null;
  reportCalls.length = 0;
  listCalls.length = 0;
  pageCalls.length = 0;
  urlSearch.reset();
  exportFile.mockReset().mockResolvedValue(undefined);
  vi.mocked(toast.error).mockClear();
});

describe("Pay-outs · access and requests", () => {
  it("is not offered on till.read alone, and asks the API nothing", () => {
    held = ["till.read"];
    render(<PayoutsPage />);
    expect(screen.getByText(/The owner can give you access/)).toBeInTheDocument();
    expect([...reportCalls, ...listCalls].every((c) => c.enabled === false)).toBe(true);
  });

  it("asks for the scope's branch and period, the report at its day/week/month and the list", () => {
    render(<PayoutsPage />);
    expect(reportCalls.at(-1)).toEqual({
      branch: "00000000-0000-0000-0000-000000000000",
      params: { ...SEPTEMBER, granularity: "day" },
      enabled: true,
    });
    expect(listCalls.at(-1)).toEqual({
      branch: "00000000-0000-0000-0000-000000000000",
      params: SEPTEMBER,
      enabled: true,
    });
  });

  it("opens on the range's period size when the link names none: Daily, Weekly up to 186 days, then Monthly", () => {
    const granularityFor = (from: string, to: string, gran?: string) => {
      range = { from, to };
      urlSearch.reset(gran ? { gran } : {});
      const { unmount } = render(<PayoutsPage />);
      const g = reportCalls.at(-1)?.params.granularity;
      const pressed = screen.getByRole("radio", { checked: true }).textContent;
      unmount();
      return [g, pressed];
    };
    expect(granularityFor(SEPTEMBER.from, SEPTEMBER.to)).toEqual(["day", "Daily"]);
    expect(granularityFor("2026-06-30T21:00:00Z", "2026-09-30T20:59:59Z")).toEqual(["week", "Weekly"]);
    expect(granularityFor("2025-12-31T22:00:00Z", "2026-12-31T21:59:59Z")).toEqual(["month", "Monthly"]);
    // A size the link names wins.
    expect(granularityFor("2025-12-31T22:00:00Z", "2026-12-31T21:59:59Z", "day")).toEqual(["day", "Daily"]);
  });
});

describe("Pay-outs · tiles", () => {
  it("opens on All pay-outs, then each type in order, Unspecified as its own", () => {
    render(<PayoutsPage />);
    expect(tileLabels()).toEqual(["All pay-outs", "Expense", "Stock purchase", "Owner withdrawal", "Staff payment", "Bank deposit", "Unspecified"]);
    // 195.00 in 4 now, against 410.00 before.
    const all = tile("All pay-outs");
    expect(within(all).getByText(fmtMoney(19500))).toBeInTheDocument();
    expect(within(all).getByText("4 pay-outs")).toBeInTheDocument();
    expect(within(all).getByText("52.4% less than the previous period")).toBeInTheDocument();
    expect(screen.getByText(`${fmtMoney(19500)} paid out in 4 pay-outs`)).toBeInTheDocument();
  });

  it("says what the page is for, not \"0 paid out\", when the period has no pay-outs", () => {
    report = loaded({ ...MOCK_PAYOUTS_REPORT(), totals: [], trend: [], by_branch: [], by_teller: [], stock_items: [], payout_rows: 0 });
    render(<PayoutsPage />);
    expect(screen.getByText("What the drawers' cash was paid out for")).toBeInTheDocument();
    expect(screen.queryByText(/paid out in/)).not.toBeInTheDocument();
  });

  it("shows each type's amount, its count and the change from the previous period", () => {
    render(<PayoutsPage />);
    // 105.00 now against 70.00 before.
    const stock = tile("Stock purchase");
    expect(within(stock).getByText(fmtMoney(10500))).toBeInTheDocument();
    expect(within(stock).getByText("2 pay-outs")).toBeInTheDocument();
    expect(within(stock).getByText("50% more than the previous period")).toBeInTheDocument();
    expect(within(stock).getByTestId("payout-change")).toHaveAttribute("title", `Previous period: ${fmtMoney(7000)}`);

    // Untyped pay-outs: their own tile, 50.00 against 90.00.
    const unspecified = tile("Unspecified");
    expect(within(unspecified).getByText(fmtMoney(5000))).toBeInTheDocument();
    expect(within(unspecified).getByText("44.4% less than the previous period")).toBeInTheDocument();
    // The corrected owner withdrawal: nothing left of it.
    expect(within(tile("Owner withdrawal")).getByText("0 pay-outs")).toBeInTheDocument();
  });

  it("words the change as none, new, same, up or down, in a neutral tone", () => {
    report = loaded({
      ...MOCK_PAYOUTS_REPORT(),
      totals: [
        { payout_type: "expense", amount: 300, count: 1 },
        { payout_type: "stock_purchase", amount: 500, count: 1 },
        { payout_type: "staff_payment", amount: 150, count: 1 },
        { payout_type: "bank_deposit", amount: 50, count: 1 },
      ],
      previous_totals: [
        { payout_type: "expense", amount: 300, count: 1 },
        { payout_type: "staff_payment", amount: 100, count: 1 },
        { payout_type: "bank_deposit", amount: 100, count: 1 },
      ],
    });
    render(<PayoutsPage />);
    const change = (label: string) => within(tile(label)).queryByTestId("payout-change");
    expect(change("Owner withdrawal")).toBeNull(); // 0 and 0: no line
    expect(change("Stock purchase")).toHaveTextContent("None in the previous period");
    expect(change("Expense")).toHaveTextContent("Same as the previous period");
    expect(change("Staff payment")).toHaveTextContent("50% more than the previous period");
    expect(change("Bank deposit")).toHaveTextContent("50% less than the previous period");
    for (const label of ["Stock purchase", "Expense", "Staff payment", "Bank deposit"]) {
      expect(change(label)?.closest(".text-muted-foreground")).not.toBeNull();
      expect(change(label)?.className ?? "").not.toMatch(/success|destructive|warning/);
    }
  });

  it("shows the change whenever the report has a previous period, and none without one", () => {
    const { unmount } = render(<PayoutsPage />);
    expect(screen.getAllByTestId("payout-change").length).toBeGreaterThan(0);
    unmount();

    report = loaded({ ...MOCK_PAYOUTS_REPORT(), previous_from: null, previous_to: null, previous_totals: [] });
    render(<PayoutsPage />);
    expect(screen.queryByTestId("payout-change")).not.toBeInTheDocument();
  });

  it("gives a newer server's type its own tile and its own row in the file, labelled with its word", async () => {
    report = loaded({
      ...MOCK_PAYOUTS_REPORT(),
      totals: [...MOCK_PAYOUTS_REPORT().totals, { payout_type: "tips_out", amount: 700, count: 1 }],
      payout_rows: 6,
    });
    render(<PayoutsPage />);
    expect(tileLabels().at(-1)).toBe("tips_out");
    expect(within(tile("tips_out")).getByText(fmtMoney(700))).toBeInTheDocument();
    expect(within(tile("All pay-outs")).getByText(fmtMoney(20200))).toBeInTheDocument();

    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    const [byType] = sheetsOf();
    const rows = byType.rows.map((r) => values(byType, r));
    expect(rows.map((r) => r[0])).toEqual(["Expense", "Stock purchase", "Owner withdrawal", "Staff payment", "Bank deposit", "Unspecified", "tips_out", "Total"]);
    expect(rows.at(-1)?.slice(0, 3)).toEqual(["Total", 5, 20200]);
  });

  it("says once when the period has too many tills for the report, with no Retry, and keeps the list", () => {
    report = failedWith(400);
    render(<PayoutsPage />);
    expect(screen.getAllByText("Too many till sessions to list for this period. Choose a shorter date range.")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(screen.queryByText(fmtMoney(0))).not.toBeInTheDocument();
    expect(listRows()).toHaveLength(5);
  });

  it("shows a failed report as a failure, never as zeros", () => {
    const refetch = vi.fn();
    report = { data: undefined, isLoading: false, isError: true, error: http(500), refetch };
    render(<PayoutsPage />);
    expect(screen.queryByText(fmtMoney(0))).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(7);
    fireEvent.click(screen.getAllByRole("button", { name: "Retry" })[0]);
    expect(refetch).toHaveBeenCalled();
  });
});

describe("Pay-outs · the trend", () => {
  it("switches between day, week and month, and names each type with its total in the legend", () => {
    render(<PayoutsPage />);
    const legend = screen.getByRole("list", { name: "Types" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      `Expense${fmtMoney(4000)}`,
      `Stock purchase${fmtMoney(10500)}`,
      `Unspecified${fmtMoney(5000)}`,
    ]);

    fireEvent.click(screen.getByRole("radio", { name: "Weekly" }));
    expect(urlSearch.get()).toMatchObject({ gran: "week" });
    expect(reportCalls.at(-1)?.params).toMatchObject({ granularity: "week" });
    fireEvent.click(screen.getByRole("radio", { name: "Monthly" }));
    expect(reportCalls.at(-1)?.params).toMatchObject({ granularity: "month" });
    // The list does not depend on it.
    expect(listCalls.at(-1)?.params).toEqual(SEPTEMBER);
  });

  it("draws the legend even with one type", () => {
    report = loaded({
      ...MOCK_PAYOUTS_REPORT(),
      totals: [{ payout_type: "expense", amount: 4000, count: 1 }],
      trend: [{ period_start: "2026-09-18", payout_type: "expense", amount: 4000, count: 1 }],
    });
    render(<PayoutsPage />);
    const legend = screen.getByRole("list", { name: "Types" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([`Expense${fmtMoney(4000)}`]);
  });

  it("says weeks start on Saturday only when Weekly", () => {
    const { unmount } = render(<PayoutsPage />);
    expect(screen.queryByText("Weeks start on Saturday.")).not.toBeInTheDocument();
    unmount();

    urlSearch.reset({ gran: "week" });
    report = loaded(MOCK_PAYOUTS_REPORT("week"));
    render(<PayoutsPage />);
    expect(screen.getByText("Weeks start on Saturday.")).toBeInTheDocument();
  });

  it("sums the chart up for a screen reader", () => {
    render(<PayoutsPage />);
    expect(screen.getByRole("img", { name: `Pay-outs per period, stacked by what they were for. ${fmtMoney(19500)} in all.` })).toBeInTheDocument();
  });
});

describe("Pay-outs · where the cash went, and the splits", () => {
  it("follows the cash taken down to what was left in the drawers, a line per cost type", () => {
    render(<PayoutsPage />);
    // Unsigned: cash in, not a change.
    expect(within(screen.getByTestId("flow-cash-taken")).getByText(fmtMoney(922_800))).toBeInTheDocument();
    expect(screen.getAllByTestId(/^flow-/).map((el) => el.dataset.testid)).toEqual([
      "flow-cash-taken",
      "flow-pay-ins",
      "flow-cost-expense",
      "flow-cost-stock_purchase",
      "flow-cost-staff_payment",
      "flow-cost-unspecified",
      "flow-owner-withdrawals",
      "flow-bank-deposits",
      "flow-safe-drops",
      "flow-adjustments",
      "flow-left",
    ]);
    expect(within(screen.getByTestId("flow-cost-stock_purchase")).getByText("Stock purchase")).toBeInTheDocument();
    expect(within(screen.getByTestId("flow-cost-stock_purchase")).getByText(fmtMoney(-10_500))).toBeInTheDocument();
    expect(within(screen.getByTestId("flow-owner-withdrawals")).getByText("Owner withdrawals")).toBeInTheDocument();
    expect(screen.queryByText("Costs")).not.toBeInTheDocument();
    expect(within(screen.getByTestId("flow-left")).getByText(fmtMoney(322_800))).toBeInTheDocument();
    expect(screen.getByText(/^Across 4 tills\. Opening floats are left out/)).toBeInTheDocument();
  });

  it("leaves Adjustments out when there were none, and says when no till opened", () => {
    const base = MOCK_PAYOUTS_REPORT();
    report = loaded({ ...base, cash_flow: { ...base.cash_flow, cash_adjustments: 0, left_in_drawers: base.cash_flow.left_in_drawers + 500 } });
    const { unmount } = render(<PayoutsPage />);
    expect(screen.queryByTestId("flow-adjustments")).not.toBeInTheDocument();
    unmount();

    report = loaded({ ...base, cash_flow: { ...base.cash_flow, tills: 0 } });
    render(<PayoutsPage />);
    expect(screen.getByText("No tills opened in this period")).toBeInTheDocument();
  });

  it("lists stock purchases by item with their share, one with no item as Not named", () => {
    render(<PayoutsPage />);
    const items = screen.getAllByTestId("stock-item");
    expect(items.map((li) => li.textContent)).toEqual([
      `Full-cream milk1 pay-out · 76.2%${fmtMoney(8000)}`,
      `Not named1 pay-out · 23.8%${fmtMoney(2500)}`,
    ]);
    // The bar is the share drawn (its words are in the line), so a screen reader skips it.
    const bar = items[0].querySelector<HTMLElement>("[data-share-fill]")!;
    expect(bar.closest("[aria-hidden]")).not.toBeNull();
    expect(bar.style.width).toBe("76.19%");
  });

  it("leaves out an item whose purchases were all corrected", () => {
    const base = MOCK_PAYOUTS_REPORT();
    report = loaded({ ...base, stock_items: [{ item_id: "ing_sugar", item_name: "Sugar", amount: 0, count: 0 }] });
    render(<PayoutsPage />);
    expect(screen.queryByTestId("stock-item")).not.toBeInTheDocument();
    expect(screen.getByText("No stock purchases in this period")).toBeInTheDocument();
  });

  it("splits by branch only across several branches, and always by who recorded them, types then Total and Pay-outs", () => {
    const { unmount } = render(<PayoutsPage />);
    expect(screen.getByText("By branch")).toBeInTheDocument();
    const teller = screen.getByText("By who recorded them").closest<HTMLElement>('[data-slot="card"]')!;
    expect(within(teller).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Recorded by", "Expense", "Stock purchase", "Unspecified", "Total", "Pay-outs",
    ]);
    unmount();

    // All branches, but only one has pay-outs: its split is the tiles again.
    const base = MOCK_PAYOUTS_REPORT();
    report = loaded({ ...base, by_branch: base.by_branch.filter((r) => r.branch_id === "branch_mad") });
    const second = render(<PayoutsPage />);
    expect(screen.queryByText("By branch")).not.toBeInTheDocument();
    second.unmount();

    report = loaded(base);
    scopeBranch = "branch_zam";
    render(<PayoutsPage />);
    expect(screen.queryByText("By branch")).not.toBeInTheDocument();
    expect(screen.getByText("By who recorded them")).toBeInTheDocument();
  });
});

describe("Pay-outs · the list", () => {
  it("lists every pay-out, a corrected one struck through and marked, an untyped one as Unspecified", () => {
    render(<PayoutsPage />);
    expect(listRows()).toHaveLength(5);
    const corrected = listRows().find((r) => within(r).queryByText("Owner, by mistake"))!;
    expect(within(corrected).getByText("Corrected")).toBeInTheDocument();
    expect(within(corrected).getByText(fmtMoney(3000))).toHaveClass("line-through");
    const untyped = listRows().find((r) => within(r).queryByText("Supplier delivery"))!;
    expect(within(untyped).getByText("Unspecified")).toBeInTheDocument();
    const advance = listRows().find((r) => within(r).queryByText("Hassan: vegetables from the market"))!;
    expect(within(advance).getByText("Expense advance")).toBeInTheDocument();
  });

  it("has a Branch column only across branches, and names an unnamed stock purchase's item", () => {
    const headers = () => within(listTable()).getAllByRole("columnheader").map((h) => h.textContent);
    const { unmount } = render(<PayoutsPage />);
    expect(headers()).toEqual(["When", "Branch", "Recorded by", "Type", "Item", "Note", "Amount"]);
    const cells = (note: string) => within(listRows().find((r) => within(r).queryByText(note))!).getAllByRole("cell").map((c) => c.textContent);
    // A stock purchase naming no item, and an expense (no item to name).
    expect(cells("Hassan: vegetables from the market")[4]).toBe("Not named");
    expect(cells("Cleaning supplies")[4]).toBe("—");
    unmount();

    scopeBranch = "branch_zam";
    render(<PayoutsPage />);
    expect(headers()).toEqual(["When", "Recorded by", "Type", "Item", "Note", "Amount"]);
  });

  it("filters by type, by who recorded it and by item, from the URL", () => {
    urlSearch.reset({ type: "unspecified" });
    const { unmount } = render(<PayoutsPage />);
    expect(listRows()).toHaveLength(1);
    expect(within(listRows()[0]).getByText("Supplier delivery")).toBeInTheDocument();
    unmount();

    urlSearch.reset({ teller: "user_omar", item: "ing_milk" });
    render(<PayoutsPage />);
    expect(listRows()).toHaveLength(1);
    expect(within(listRows()[0]).getByText("Milk, 10 L from the corner shop")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(listRows()).toHaveLength(5);
  });

  it("searches the notes", async () => {
    render(<PayoutsPage />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search notes" }), { target: { value: "cleaning" } });
    await waitFor(() => expect(listRows()).toHaveLength(1));
    expect(within(listRows()[0]).getByText("Cleaning supplies")).toBeInTheDocument();
    expect(urlSearch.get()).toMatchObject({ q: "cleaning" });
  });

  it("says when no pay-out matches, and when the range is too long to list (no Retry)", () => {
    urlSearch.reset({ q: "nothing like this" });
    const { unmount } = render(<PayoutsPage />);
    expect(screen.getByText("No pay-outs match these filters")).toBeInTheDocument();
    unmount();

    urlSearch.reset();
    list = failedWith(400);
    render(<PayoutsPage />);
    expect(screen.getByText("Too many pay-outs to list for this period. Choose a shorter date range.")).toBeInTheDocument();
  });
});

describe("Pay-outs · when Export is offered", () => {
  it("is off while the report or the list is still loading", () => {
    report = loading();
    const first = render(<PayoutsPage />);
    expect(exportButton()).toBeDisabled();
    first.unmount();

    report = loaded(MOCK_PAYOUTS_REPORT());
    list = loading();
    render(<PayoutsPage />);
    expect(exportButton()).toBeDisabled();
  });

  it("is off when the report failed or was refused", () => {
    report = failedWith(500);
    const first = render(<PayoutsPage />);
    expect(exportButton()).toBeDisabled();
    first.unmount();

    report = failedWith(400);
    render(<PayoutsPage />);
    expect(exportButton()).toBeDisabled();
  });

  it("stays on when only the list on screen is refused, and when everything loaded", () => {
    list = failedWith(400);
    const first = render(<PayoutsPage />);
    expect(exportButton()).toBeEnabled();
    first.unmount();

    list = loaded(MOCK_PAYOUT_ROWS);
    render(<PayoutsPage />);
    expect(exportButton()).toBeEnabled();
  });
});

describe("Pay-outs · export", () => {
  it("writes By type first, then every pay-out, with their columns", async () => {
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));

    const [byType, rows] = sheetsOf();
    expect(byType.name).toBe("By type");
    expect(byType.subtitle).toBe("01 Sept 2026 to 30 Sept 2026");
    expect(byType.columns.map((c) => c.header)).toEqual(["Type", "Pay-outs", "Amount", "Previous period", "Change"]);
    expect(byType.columns.map((c) => c.type)).toEqual(["text", "integer", "money", "money", "percent"]);
    expect(byType.rows.map((r) => values(byType, r))).toEqual([
      ["Expense", 1, 4000, 5000, -0.2],
      ["Stock purchase", 2, 10500, 7000, 0.5],
      ["Owner withdrawal", 0, 0, 0, null],
      ["Staff payment", 0, 0, 0, null],
      ["Bank deposit", 0, 0, 20000, -1],
      ["Unspecified", 1, 5000, 9000, (5000 - 9000) / 9000],
      ["Total", 4, 19500, 41000, (19500 - 41000) / 41000],
    ]);

    expect(rows.name).toBe("Every pay-out");
    expect(rows.subtitle).toBe("01 Sept 2026 to 30 Sept 2026");
    expect(rows.columns.map((c) => c.header)).toEqual([
      "Business day", "When", "Branch", "Recorded by", "Type", "Item", "Note", "Amount", "Corrected", "Expense advance",
    ]);
    expect(rows.columns.map((c) => c.type)).toEqual(["text", "dateTime", "text", "text", "text", "text", "text", "money", "text", "text"]);
    expect(rows.rows.map((r) => values(rows, r))).toEqual([
      ["2026-09-18", "2026-09-18T14:20:00Z", "Maadi", "Omar Fathy", "Stock purchase", "Full-cream milk", "Milk, 10 L from the corner shop", 8000, "No", "No"],
      ["2026-09-18", "2026-09-18T11:05:00Z", "Maadi", "Omar Fathy", "Expense", "", "Cleaning supplies", 4000, "No", "No"],
      ["2026-09-18", "2026-09-18T10:40:00Z", "Zamalek", "Nour Adel", "Owner withdrawal", "", "Owner, by mistake", 3000, "Yes", "No"],
      ["2026-09-18", "2026-09-18T09:15:00Z", "Zamalek", "Nour Adel", "Stock purchase", "Not named", "Hassan: vegetables from the market", 2500, "No", "Yes"],
      ["2026-09-18", "2026-09-18T08:30:00Z", "Zamalek", "Nour Adel", "Unspecified", "", "Supplier delivery", 5000, "No", "No"],
    ]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("reads the pay-outs a page at a time, marked as an export, and applies the list's filters", async () => {
    urlSearch.reset({ type: "stock_purchase" });
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    expect(pageCalls).toEqual([
      { branch: "00000000-0000-0000-0000-000000000000", params: { ...SEPTEMBER, limit: 2000, offset: 0 }, headers: { "X-Madar-Export": "1" } },
    ]);
    const rows = sheetsOf()[1];
    expect(rows.rows.map((r) => (r as PayoutRow).id)).toEqual(["po_1", "po_4"]);
  });

  it("drops the change columns when the report has no previous period", async () => {
    report = loaded({ ...MOCK_PAYOUTS_REPORT(), previous_from: null, previous_to: null, previous_totals: [] });
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    expect(sheetsOf()[0].columns.map((c) => c.header)).toEqual(["Type", "Pay-outs", "Amount"]);
  });

  it("with the list on screen refused, still writes every pay-out, past 5,000, after asking", async () => {
    everyRow = manyRows(5_500);
    list = failedWith(400);
    report = loaded({ ...MOCK_PAYOUTS_REPORT(), payout_rows: 5_500 });
    urlSearch.reset({ type: "expense" });
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    // A large export is confirmed first, by the report's own count.
    const ask = await screen.findByRole("dialog", { name: "Export 5,500 rows?" });
    fireEvent.click(within(ask).getByRole("button", { name: "Export anyway" }));
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));

    expect(pageCalls.map((c) => [c.params.limit, c.params.offset])).toEqual([[2000, 0], [2000, 2000], [2000, 4000]]);
    const rows = sheetsOf()[1];
    // Every other one of the 5,500 is an expense.
    expect(rows.rows).toHaveLength(2_750);
    expect(new Set(rows.rows.map((r) => (r as PayoutRow).id)).size).toBe(2_750);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("writes no file and says so when a page fails", async () => {
    everyRow = manyRows(5_500);
    list = failedWith(400);
    report = loaded({ ...MOCK_PAYOUTS_REPORT(), payout_rows: 5_500 });
    failAt = 2000;
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Export 5,500 rows?" })).getByRole("button", { name: "Export anyway" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(exportFile).not.toHaveBeenCalled();
  });

  it("makes the By type sheet alone without reading the pay-outs", async () => {
    list = failedWith(400);
    render(<PayoutsPage />);
    await exportVia({ format: "CSV", sheet: "By type" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    expect(pageCalls).toEqual([]);
    expect(exportFile.mock.calls[0][1]).toEqual({ sheet: 0 });
  });
});
