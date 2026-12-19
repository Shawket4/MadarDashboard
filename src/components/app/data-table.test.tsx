import { afterEach, describe, expect, it, vi, beforeAll } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import "@/i18n";
import { DataTable } from "./data-table";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaging } from "@/hooks/use-paging";
import { setPageSize } from "@/lib/paging";
import { goTo, pager, pagerText, pickPageSize, stubSelectDom } from "@/test/pager";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: vi.fn(() => false) }));

beforeAll(() => {
  // jsdom has no ResizeObserver
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

type Row = { id: string; name: string; total: string };
const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "total", header: "Total", meta: { numeric: true } },
];
const rows: Row[] = [
  { id: "a", name: "Latte", total: "EGP 60.00" },
  { id: "b", name: "Mocha", total: "EGP 75.00" },
];

describe("DataTable states", () => {
  it("draws skeleton rows in its own grid while loading, never the empty state", () => {
    const { container } = render(
      <DataTable columns={columns} data={[]} loading emptyState={<p>nothing yet</p>} getRowId={(r) => r.id} />,
    );
    expect(container.querySelector("thead")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    expect(screen.queryByText("nothing yet")).not.toBeInTheDocument();
  });

  it("shows an error with Retry instead of an empty table", () => {
    const onRetry = vi.fn();
    render(<DataTable columns={columns} data={[]} error="Network down" onRetry={onRetry} emptyState={<p>nothing yet</p>} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Network down");
    expect(screen.queryByText("nothing yet")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("draws the empty state for an empty list", () => {
    render(<DataTable columns={columns} data={[]} emptyState={<p>nothing yet</p>} />);
    expect(screen.getByText("nothing yet")).toBeInTheDocument();
  });

  it("marks numeric cells tabular + end-aligned and the selected row", () => {
    const { container } = render(<DataTable columns={columns} data={rows} getRowId={(r) => r.id} selectedRowId="b" />);
    const cell = screen.getByText("EGP 60.00").closest("td")!;
    expect(cell.className).toMatch(/tabular-nums/);
    expect(cell.className).toMatch(/text-end/);
    expect(container.querySelector('tr[data-state="selected"]')).toHaveTextContent("Mocha");
  });

  it("expands a row and keeps row actions from opening the row", () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        onRowClick={onRowClick}
        renderExpanded={(r) => <p>detail of {r.name}</p>}
        rowActions={(r) => <button type="button">act {r.name}</button>}
      />,
    );
    fireEvent.click(screen.getByText("act Latte"));
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: /details/i })[0]);
    expect(screen.getByText("detail of Latte")).toBeInTheDocument();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("on a phone never nests the row actions' buttons inside the row's button", () => {
    // Phone cards: the row used to be a <button> wrapping every row action,
    // invalid HTML React warns about (E2E: Employees' "End employment").
    vi.mocked(useIsMobile).mockReturnValue(true);
    const onRowClick = vi.fn();
    const act = vi.fn();
    const { container } = render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        onRowClick={onRowClick}
        rowActions={(r) => <button type="button" onClick={act}>act {r.name}</button>}
      />,
    );
    expect(container.querySelector("button button")).toBeNull();
    fireEvent.click(screen.getByText("act Latte"));
    expect(act).toHaveBeenCalledOnce();
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Latte" }));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
    vi.mocked(useIsMobile).mockReturnValue(false);
  });

  it("on a phone a labelless actions column reads Actions, named with the row, never its id", () => {
    // Walk (AR 412): the purchasing cards showed the raw column id "actions".
    vi.mocked(useIsMobile).mockReturnValue(true);
    const withActions: ColumnDef<Row, unknown>[] = [
      ...columns,
      { id: "actions", cell: ({ row }) => <button type="button">more {row.original.name}</button> },
      { id: "flag", cell: () => <span>x</span> },
    ];
    render(<DataTable columns={withActions} data={rows} getRowId={(r) => r.id} />);
    expect(screen.queryByText("actions")).toBeNull();
    expect(screen.queryByText("flag")).toBeNull();
    expect(screen.getAllByText("Actions").length).toBe(rows.length);
    const group = screen.getByRole("group", { name: "Actions Latte" });
    expect(within(group).getByRole("button", { name: "more Latte" })).toBeInTheDocument();
    vi.mocked(useIsMobile).mockReturnValue(false);
  });

  it("on a phone never nests a cell's button inside the row's button, and both still work", () => {
    // E2E: Payroll's phone cards wrapped each row's "Mark paid" cell button.
    vi.mocked(useIsMobile).mockReturnValue(true);
    const onRowClick = vi.fn();
    const pay = vi.fn();
    const withButton: ColumnDef<Row, unknown>[] = [
      ...columns,
      { id: "pay", header: "Paid", cell: ({ row }) => <button type="button" onClick={pay}>pay {row.original.name}</button> },
    ];
    const { container } = render(<DataTable columns={withButton} data={rows} getRowId={(r) => r.id} onRowClick={onRowClick} />);
    expect(container.querySelector("button button")).toBeNull();
    fireEvent.click(screen.getByText("pay Latte"));
    expect(pay).toHaveBeenCalledOnce();
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Latte" }));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
    vi.mocked(useIsMobile).mockReturnValue(false);
  });

  it("opens only the rows isRowClickable allows; the rest are plain rows", () => {
    // Users: a branch manager's owner rows opened an edit dialog the server refuses.
    const onRowClick = vi.fn();
    const { container } = render(
      <DataTable columns={columns} data={rows} getRowId={(r) => r.id} onRowClick={onRowClick} isRowClickable={(r) => r.id === "b"} />,
    );
    const [latte, mocha] = Array.from(container.querySelectorAll("tbody tr"));
    fireEvent.click(latte);
    fireEvent.keyDown(latte, { key: "Enter" });
    expect(onRowClick).not.toHaveBeenCalled();
    expect(latte).not.toHaveAttribute("tabindex");
    expect(latte.className).not.toMatch(/cursor-pointer/);
    fireEvent.click(mocha);
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
    expect(mocha).toHaveAttribute("tabindex", "0");
  });

  it("on a phone a row isRowClickable refuses is no button", () => {
    vi.mocked(useIsMobile).mockReturnValue(true);
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} data={rows} getRowId={(r) => r.id} onRowClick={onRowClick} isRowClickable={(r) => r.id === "b"} />);
    expect(screen.queryByRole("button", { name: /Latte/ })).toBeNull();
    fireEvent.click(screen.getByText("Latte"));
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Mocha/ }));
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
    vi.mocked(useIsMobile).mockReturnValue(false);
  });

  it("W1 trims the search: outer spaces never hide a match", () => {
    render(<DataTable columns={columns} data={rows} searchPlaceholder="Search" />);
    const box = screen.getByRole("searchbox", { name: "Search" });
    fireEvent.change(box, { target: { value: "  mocha " } });
    expect(screen.getByText("Mocha")).toBeInTheDocument();
    expect(screen.queryByText("Latte")).not.toBeInTheDocument();
    // The box keeps what was typed.
    expect(box).toHaveValue("  mocha ");
    // Spaces alone are no filter.
    fireEvent.change(box, { target: { value: "   " } });
    expect(screen.getByText("Latte")).toBeInTheDocument();
    expect(screen.getByText("Mocha")).toBeInTheDocument();
  });
});

// ── Paging: the shared pager, at the device's rows per page ──────────────────

const many = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, name: `Row ${i + 1}`, total: `EGP ${i + 1}.00` }));
const shownNames = () => screen.getAllByText(/^Row \d+$/).map((el) => el.textContent);

describe("DataTable paging", () => {
  beforeAll(stubSelectDom);
  // The table is still mounted when this runs, and it follows the stored size.
  afterEach(() => act(() => setPageSize(25)));

  it("pages the rows it holds 25 at a time, with the shared pager", () => {
    render(<DataTable columns={columns} data={many(60)} getRowId={(r) => r.id} />);
    expect(shownNames()).toHaveLength(25);
    expect(pagerText()).toContain("1–25 of 60");
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(shownNames()[0]).toBe("Row 26");
    goTo("3");
    expect(shownNames()).toEqual(many(60).slice(50).map((r) => r.name));
    expect(pagerText()).toContain("51–60 of 60");
  });

  it("a short list carries no pager", () => {
    render(<DataTable columns={columns} data={many(8)} getRowId={(r) => r.id} />);
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("a size pick shows that many rows, keeps the first row on screen, and the next table opens at it", async () => {
    const first = render(<DataTable columns={columns} data={many(120)} getRowId={(r) => r.id} />);
    goTo("3"); // rows 51–75
    await pickPageSize(50);
    expect(shownNames()).toHaveLength(50);
    expect(shownNames()[0]).toBe("Row 51");
    first.unmount();
    render(<DataTable columns={columns} data={many(120)} getRowId={(r) => r.id} />);
    expect(shownNames()).toHaveLength(50);
    expect(pagerText()).toContain("1–50 of 120");
  });

  it("200 rows a page draws all 200", async () => {
    setPageSize(200);
    render(<DataTable columns={columns} data={many(450)} getRowId={(r) => r.id} />);
    expect(shownNames()).toHaveLength(200);
    expect(pagerText()).toContain("1–200 of 450");
  });

  it("a search starts again on page 1 and pages what matches", () => {
    render(<DataTable columns={columns} data={many(60)} getRowId={(r) => r.id} searchPlaceholder="Search" />);
    goTo("2");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "Row 1" } });
    // Row 1 and Row 10–19: eleven rows, one page.
    expect(shownNames()).toHaveLength(11);
    expect(pagerText()).toContain("1–11 of 11");
  });

  it("server paging: draws the one page it is given and asks for the others", () => {
    const onPage = vi.fn();
    function Served() {
      const paging = usePaging();
      return (
        <DataTable
          columns={columns}
          data={many(25)}
          getRowId={(r) => r.id}
          serverPaging={{ ...paging, setPage: (p) => { onPage(p); paging.setPage(p); }, total: 1240 }}
        />
      );
    }
    render(<Served />);
    // Never sliced here: the page is the server's.
    expect(shownNames()).toHaveLength(25);
    expect(pagerText()).toContain("1–25 of 1,240");
    fireEvent.click(within(pager()).getByRole("button", { name: "Page 50" }));
    expect(onPage).toHaveBeenLastCalledWith(50);
    goTo("7");
    expect(onPage).toHaveBeenLastCalledWith(7);
  });

  it("server paging without a total: no “of”, Next while more rows exist", () => {
    function Served() {
      const [page, setPage] = useState(2);
      return (
        <DataTable
          columns={columns}
          data={many(25)}
          getRowId={(r) => r.id}
          serverPaging={{ page, size: 25, setPage, setSize: () => {}, hasMore: page < 3 }}
        />
      );
    }
    render(<Served />);
    expect(pagerText()).toContain("26–50");
    expect(pagerText()).not.toContain(" of ");
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(within(pager()).getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("a window of rows: pages what it holds, and paging past it widens it (no Load more button)", () => {
    const onMore = vi.fn();
    function Windowed() {
      const [held, setHeld] = useState(50);
      return (
        <DataTable
          columns={columns}
          data={many(held)}
          getRowId={(r) => r.id}
          more={{ hasMore: held < 100, onMore: () => { onMore(); setHeld(100); } }}
        />
      );
    }
    render(<Windowed />);
    expect(screen.queryByRole("button", { name: /load more/i })).not.toBeInTheDocument();
    expect(pagerText()).toContain("1–25");
    expect(pagerText()).not.toContain(" of ");
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(onMore).not.toHaveBeenCalled();
    // Past the 50 rows held: the window widens and the page follows.
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(onMore).toHaveBeenCalledOnce();
    expect(shownNames()[0]).toBe("Row 51");
    // Everything is held now: the total is known.
    expect(pagerText()).toContain("51–75 of 100");
  });

  it("on a phone the pager is Previous / Next with “Page 2 of 3”", () => {
    vi.mocked(useIsMobile).mockReturnValue(true);
    render(<DataTable columns={columns} data={many(60)} getRowId={(r) => r.id} />);
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(pager()).toHaveAttribute("data-layout", "narrow");
    expect(pagerText()).toContain("Page 2 of 3");
    vi.mocked(useIsMobile).mockReturnValue(false);
  });
});
