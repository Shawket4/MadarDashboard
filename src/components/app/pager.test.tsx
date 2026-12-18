import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";

import i18n from "@/i18n";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaging } from "@/hooks/use-paging";
import { getPageSize, pagingView, setPageSize } from "@/lib/paging";
import { goTo, pager, pagerText, pickPageSize, stubSelectDom } from "@/test/pager";

import { Pager, pagerShows } from "./pager";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: vi.fn(() => false) }));

beforeAll(stubSelectDom);
afterEach(async () => {
  vi.mocked(useIsMobile).mockReturnValue(false);
  // The list is still mounted here, and it follows the stored size.
  act(() => setPageSize(25));
  await act(async () => {
    await i18n.changeLanguage("en");
  });
});

/** A list of `total` rows paged by the shared hook, as every list is. */
function List({ total, onPage }: { total: number; onPage?: (page: number) => void }) {
  const paging = usePaging();
  const view = pagingView({ page: paging.page, size: paging.size, total });
  return (
    <Pager
      view={view}
      onPageChange={(p) => {
        onPage?.(p);
        paging.setPage(p);
      }}
      onSizeChange={paging.setSize}
    />
  );
}

/** Jump to a page (through "Go to page") before a test's own steps. */
const startOn = (page: number) => goTo(String(page));

const pageButtons = () =>
  within(pager())
    .getAllByRole("button", { name: /^Page / })
    .map((b) => b.textContent);

describe("Pager, wide", () => {
  it("shows rows per page, the range, numbered pages with a gap, and Go to page", () => {
    render(<List total={1240} />);
    startOn(2);
    expect(pager()).toHaveAttribute("data-layout", "wide");
    expect(pagerText()).toContain("26–50 of 1,240");
    // The owner's example: 1 2 3 4 5 … 50, the current page marked.
    expect(pageButtons()).toEqual(["1", "2", "3", "4", "5", "50"]);
    expect(within(pager()).getByText("…")).toBeInTheDocument();
    expect(within(pager()).getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    expect(within(pager()).getByRole("combobox", { name: "Rows per page" })).toHaveTextContent("25");
    expect(within(pager()).getByRole("textbox", { name: "Go to page" })).toBeInTheDocument();
  });

  it("moves with the numbers and the arrows, and stops at both ends", () => {
    const onPage = vi.fn();
    render(<List total={1240} onPage={onPage} />);
    expect(within(pager()).getByRole("button", { name: "Previous" })).toBeDisabled();
    fireEvent.click(within(pager()).getByRole("button", { name: "Page 50" }));
    expect(onPage).toHaveBeenLastCalledWith(50);
    expect(pagerText()).toContain("1,226–1,240 of 1,240");
    expect(pageButtons()).toEqual(["1", "46", "47", "48", "49", "50"]);
    expect(within(pager()).getByRole("button", { name: "Next" })).toBeDisabled();
    fireEvent.click(within(pager()).getByRole("button", { name: "Previous" }));
    expect(onPage).toHaveBeenLastCalledWith(49);
  });

  it("Go to page: a number jumps, past the end is the last page, 0 is page 1", () => {
    const onPage = vi.fn();
    render(<List total={1240} onPage={onPage} />);
    goTo("12");
    expect(onPage).toHaveBeenLastCalledWith(12);
    expect(pagerText()).toContain("276–300 of 1,240");
    // The field empties once it has taken the reader there.
    expect(within(pager()).getByRole("textbox", { name: "Go to page" })).toHaveValue("");
    goTo("999");
    expect(onPage).toHaveBeenLastCalledWith(50);
    goTo("0");
    expect(onPage).toHaveBeenLastCalledWith(1);
    // Arabic-Indic digits read as numbers.
    goTo("٣");
    expect(onPage).toHaveBeenLastCalledWith(3);
  });

  it("Go to page: what is not a whole number is rejected and the list stays", () => {
    const onPage = vi.fn();
    render(<List total={1240} onPage={onPage} />);
    startOn(4);
    onPage.mockClear();
    for (const junk of ["abc", "2.5", "-3", "", "1,240"]) {
      goTo(junk);
      expect(onPage).not.toHaveBeenCalled();
      expect(pagerText()).toContain("76–100 of 1,240");
    }
    const box = within(pager()).getByRole("textbox", { name: "Go to page" });
    goTo("abc");
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(within(pager()).getByRole("alert")).toHaveTextContent("Enter a page number");
    // Typing again clears the complaint.
    fireEvent.change(box, { target: { value: "7" } });
    expect(box).not.toHaveAttribute("aria-invalid");
  });

  it("changing the size keeps the first visible row on screen", async () => {
    render(<List total={1240} />);
    startOn(3); // rows 51–75 at 25 a page
    expect(pagerText()).toContain("51–75 of 1,240");
    await pickPageSize(50);
    // Row 51 is on page 2 of 50-row pages.
    expect(pagerText()).toContain("51–100 of 1,240");
    await pickPageSize(10);
    expect(pagerText()).toContain("51–60 of 1,240");
    expect(within(pager()).getByRole("button", { name: "Page 6" })).toHaveAttribute("aria-current", "page");
  });

  it("offers the five sizes and remembers the pick on the device for every list", async () => {
    const first = render(<List total={1240} />);
    fireEvent.keyDown(within(pager()).getByRole("combobox", { name: "Rows per page" }), { key: "ArrowDown" });
    expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual(["10", "25", "50", "100", "200"]);
    fireEvent.click(screen.getByRole("option", { name: "100" }));
    expect(getPageSize()).toBe(100);
    expect(localStorage.getItem("madar.list.pageSize")).toBe("100");
    first.unmount();
    // Another list, opened later: it starts at the remembered size.
    render(<List total={640} />);
    expect(within(pager()).getByRole("combobox", { name: "Rows per page" })).toHaveTextContent("100");
    expect(pagerText()).toContain("1–100 of 640");
  });

  it("an unknown total has no “of”, and ends in a gap while more rows exist", () => {
    function Unknown() {
      const [page, setPage] = useState(3);
      return <Pager view={pagingView({ page, size: 25, shown: 25, hasMore: true })} onPageChange={setPage} onSizeChange={() => {}} />;
    }
    render(<Unknown />);
    expect(pagerText()).toContain("51–75");
    expect(pagerText()).not.toContain(" of ");
    expect(pageButtons()).toEqual(["1", "2", "3", "4"]);
    expect(within(pager()).getByText("…")).toBeInTheDocument();
    // "Go to page" reaches the furthest page known to exist.
    goTo("40");
    expect(pagerText()).toContain("76–100");
  });
});

describe("Pager, narrow", () => {
  it("shows rows per page, “Page 3 of 50”, Previous and Next only", () => {
    vi.mocked(useIsMobile).mockReturnValue(true);
    function Narrow() {
      const [page, setPage] = useState(3);
      return <Pager view={pagingView({ page, size: 25, total: 1240 })} onPageChange={setPage} onSizeChange={() => {}} />;
    }
    render(<Narrow />);
    expect(pager()).toHaveAttribute("data-layout", "narrow");
    expect(pagerText()).toContain("Page 3 of 50");
    expect(within(pager()).queryByRole("button", { name: /^Page / })).not.toBeInTheDocument();
    expect(within(pager()).queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(pager()).getByRole("combobox", { name: "Rows per page" })).toBeInTheDocument();
    fireEvent.click(within(pager()).getByRole("button", { name: "Next" }));
    expect(pagerText()).toContain("Page 4 of 50");
    fireEvent.click(within(pager()).getByRole("button", { name: "Previous" }));
    fireEvent.click(within(pager()).getByRole("button", { name: "Previous" }));
    expect(pagerText()).toContain("Page 2 of 50");
  });
});

describe("Pager, Arabic", () => {
  it("reads right to left: Arabic words, Latin figures each kept whole", async () => {
    await i18n.changeLanguage("ar");
    render(<List total={1240} />);
    goTo("2");
    const range = pager().querySelector('[data-slot="pager-range"]')!.textContent!;
    // "26–50 من 1,240": the range and the total are each isolated left-to-right.
    expect(range).toBe("⁦26–50⁩ من ⁦1,240⁩");
    expect(within(pager()).getByRole("button", { name: "التالي" })).toBeEnabled();
    expect(within(pager()).getByRole("button", { name: "السابق" })).toBeEnabled();
    expect(within(pager()).getByRole("combobox", { name: "عدد الصفوف في الصفحة" })).toBeInTheDocument();
    // The arrows flip with the reading direction.
    expect(within(pager()).getByRole("button", { name: "التالي" }).querySelector("svg")).toHaveClass("rtl:rotate-180");
    goTo("٥٠");
    expect(pagerText()).toContain("1,226–1,240 من 1,240");
  });

  it("narrow in Arabic: صفحة 3 من 50", async () => {
    await i18n.changeLanguage("ar");
    vi.mocked(useIsMobile).mockReturnValue(true);
    render(<Pager view={pagingView({ page: 3, size: 25, total: 1240 })} onPageChange={() => {}} onSizeChange={() => {}} />);
    expect(pagerText()).toContain("صفحة 3 من 50");
  });
});

describe("pagerShows", () => {
  it("a short list on one page carries no pager; a list a size could change does", () => {
    expect(pagerShows(pagingView({ page: 1, size: 25, total: 0 }))).toBe(false);
    expect(pagerShows(pagingView({ page: 1, size: 25, total: 10 }))).toBe(false);
    // 11 rows fit one page of 25, but 10 a page would split them: the picker is offered.
    expect(pagerShows(pagingView({ page: 1, size: 25, total: 11 }))).toBe(true);
    expect(pagerShows(pagingView({ page: 1, size: 10, total: 11 }))).toBe(true);
    expect(pagerShows(pagingView({ page: 1, size: 25, shown: 25, hasMore: true }))).toBe(true);
    expect(pagerShows(pagingView({ page: 1, size: 25, shown: 4, hasMore: false }))).toBe(false);
  });
});
