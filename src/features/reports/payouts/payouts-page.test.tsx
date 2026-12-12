/**
 * Reports › Pay-outs: what the page asks the API for, the totals per type
 * (Unspecified as its own) with the change from the previous period, the
 * day/week/month switch, where the cash went, the list's filters and its
 * corrected rows, and what the export carries.
 */
import { AxiosError, type AxiosResponse } from "axios";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_PAYOUT_ROWS, MOCK_PAYOUTS_REPORT } from "@/data/api/mock/data";
import type { PayoutRow, PayoutsReport } from "@/data/api/generated/models";
import { fmtMoney } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { exportVia } from "@/test/export-panel";
import { urlSearch } from "@/test/url-search-mock";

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

type Result<T> = { data?: T; isLoading: boolean; isError: boolean; error: unknown; refetch: () => void };
let held: string[] = [];
let scopeBranch: string | null = null;
let report: Result<PayoutsReport>;
let list: Result<PayoutRow[]>;
const reportCalls: { branch: string; params: Record<string, unknown>; enabled: boolean | undefined }[] = [];
const listCalls: { branch: string; params: Record<string, unknown>; enabled: boolean | undefined }[] = [];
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
    // Cairo is UTC+3 in September: the 1st to the 30th, local.
    from: "2026-08-31T21:00:00Z",
    to: "2026-09-30T20:59:59Z",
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
}));

const i18n = (await import("@/i18n")).default;
const { PayoutsPage } = await import("./payouts-page");

const loaded = <T,>(data: T): Result<T> => ({ data, isLoading: false, isError: false, error: null, refetch: vi.fn() });
const http = (status: number) => new AxiosError("x", "ERR", undefined, undefined, { status, data: {} } as AxiosResponse);
/** The tile whose label is `label`. */
const tile = (label: string) =>
  screen.getAllByText(label).map((el) => el.closest<HTMLElement>('[data-slot="card"]')).find((c) => c && within(c).queryByText(/pay-outs?$/))!;
/** The list's table: the one with a Note column. */
const listTable = () => screen.getAllByRole("table").find((t) => within(t).queryByRole("columnheader", { name: /Note/ }))!;
const listRows = () => within(listTable()).getAllByRole("row").slice(1);

beforeEach(async () => {
  await i18n.changeLanguage("en");
  held = ["till.read", "till.read.branch"];
  scopeBranch = null;
  report = loaded(MOCK_PAYOUTS_REPORT("day"));
  list = loaded(MOCK_PAYOUT_ROWS);
  reportCalls.length = 0;
  listCalls.length = 0;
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
      params: { from: "2026-08-31T21:00:00Z", to: "2026-09-30T20:59:59Z", granularity: "day" },
      enabled: true,
    });
    expect(listCalls.at(-1)).toEqual({
      branch: "00000000-0000-0000-0000-000000000000",
      params: { from: "2026-08-31T21:00:00Z", to: "2026-09-30T20:59:59Z" },
      enabled: true,
    });
  });
});

describe("Pay-outs · totals per type", () => {
  it("shows every type, Unspecified as its own, with its count and the change from the previous period", () => {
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

    // Nothing now, 200.00 before; nothing in either for staff payments.
    expect(within(tile("Bank deposit")).getByText("100% less than the previous period")).toBeInTheDocument();
    expect(within(tile("Staff payment")).queryByTestId("payout-change")).not.toBeInTheDocument();
    // The corrected owner withdrawal: nothing left of it.
    expect(within(tile("Owner withdrawal")).getByText("0 pay-outs")).toBeInTheDocument();

    expect(screen.getByText(`${fmtMoney(19500)} paid out in 4 pay-outs`)).toBeInTheDocument();
  });

  it("names no change when there is no previous period to compare with", () => {
    report = loaded({ ...MOCK_PAYOUTS_REPORT(), previous_from: null, previous_to: null, previous_totals: [] });
    render(<PayoutsPage />);
    expect(screen.queryByTestId("payout-change")).not.toBeInTheDocument();
  });

  it("shows a failed report as a failure, never as zeros", () => {
    const refetch = vi.fn();
    report = { data: undefined, isLoading: false, isError: true, error: http(500), refetch };
    render(<PayoutsPage />);
    expect(screen.queryByText(fmtMoney(0))).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(6);
    fireEvent.click(screen.getAllByRole("button", { name: "Retry" })[0]);
    expect(refetch).toHaveBeenCalled();
  });
});

describe("Pay-outs · the trend", () => {
  it("switches between day, week and month, and names each type in its legend", () => {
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
    expect(listCalls.at(-1)?.params).toEqual({ from: "2026-08-31T21:00:00Z", to: "2026-09-30T20:59:59Z" });
  });
});

describe("Pay-outs · where the cash went, and the splits", () => {
  it("follows the cash taken down to what was left in the drawers", () => {
    render(<PayoutsPage />);
    expect(within(screen.getByTestId("flow-cash-taken")).getByText(fmtMoney(922_800))).toBeInTheDocument();
    expect(within(screen.getByTestId("flow-costs")).getByText(fmtMoney(-19_500))).toBeInTheDocument();
    expect(within(screen.getByTestId("flow-left")).getByText(fmtMoney(322_800))).toBeInTheDocument();
    expect(screen.getByText(/^Across 4 tills\./)).toBeInTheDocument();
  });

  it("lists stock purchases by item, one with no item as Not named", () => {
    render(<PayoutsPage />);
    const items = screen.getAllByTestId("stock-item").map((li) => li.textContent);
    expect(items).toEqual([`Full-cream milk1 pay-out${fmtMoney(8000)}`, `Not named1 pay-out${fmtMoney(2500)}`]);
  });

  it("splits by branch only across branches, and always by who recorded them", () => {
    const { unmount } = render(<PayoutsPage />);
    expect(screen.getByText("By branch")).toBeInTheDocument();
    expect(screen.getByText("By who recorded them")).toBeInTheDocument();
    unmount();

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
    list = { data: undefined, isLoading: false, isError: true, error: http(400), refetch: vi.fn() };
    render(<PayoutsPage />);
    expect(screen.getByText("Too many pay-outs to list for this period. Choose a shorter date range.")).toBeInTheDocument();
  });
});

describe("Pay-outs · export", () => {
  it("exports the listed pay-outs (as filtered) and the totals by type", async () => {
    urlSearch.reset({ type: "stock_purchase" });
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));

    type Sheet = { name: string; rows: unknown[]; columns: { header: string; accessor: (r: unknown) => unknown; type: string; total?: boolean }[]; totals?: boolean };
    const { sheets } = exportFile.mock.calls[0][0] as { sheets: Sheet[] };
    const [rows, byType] = sheets;
    expect(rows.name).toBe("Every pay-out");
    expect(rows.columns.map((c) => c.header)).toEqual([
      "Business date", "When", "Branch", "Branch ref.", "Recorded by", "Type", "Item", "Note", "Amount", "Corrected", "Expense advance",
    ]);
    expect(rows.columns.map((c) => c.type)).toEqual(["text", "dateTime", "text", "text", "text", "text", "text", "text", "money", "bool", "bool"]);
    const values = (s: Sheet, r: unknown) => s.columns.map((c) => c.accessor(r));
    expect(rows.rows.map((r) => values(rows, r))).toEqual([
      ["2026-09-18", "2026-09-18T14:20:00Z", "Maadi", "MAD", "Omar Fathy", "Stock purchase", "Full-cream milk", "Milk, 10 L from the corner shop", 8000, false, false],
      ["2026-09-18", "2026-09-18T09:15:00Z", "Zamalek", "ZAM", "Nour Adel", "Stock purchase", "", "Hassan: vegetables from the market", 2500, false, true],
    ]);

    expect(byType.name).toBe("By type");
    expect(byType.totals).toBe(true);
    expect(byType.columns.map((c) => c.header)).toEqual(["Type", "Pay-outs", "Amount", "Previous period"]);
    expect(byType.rows.map((r) => values(byType, r))).toEqual([
      ["Expense", 1, 4000, 5000],
      ["Stock purchase", 2, 10500, 7000],
      ["Owner withdrawal", 0, 0, 0],
      ["Staff payment", 0, 0, 0],
      ["Bank deposit", 0, 0, 20000],
      ["Unspecified", 1, 5000, 9000],
    ]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("exports a corrected pay-out marked as corrected", async () => {
    urlSearch.reset({ type: "owner_withdrawal" });
    render(<PayoutsPage />);
    await exportVia({ format: "Excel" });
    await waitFor(() => expect(exportFile).toHaveBeenCalledTimes(1));
    const { sheets } = exportFile.mock.calls[0][0] as { sheets: { rows: unknown[]; columns: { header: string; accessor: (r: unknown) => unknown }[] }[] };
    const corrected = sheets[0].columns.find((c) => c.header === "Corrected")!;
    expect(sheets[0].rows.map((r) => corrected.accessor(r))).toEqual([true]);
  });
});
