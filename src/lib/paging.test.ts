import { afterEach, describe, expect, it } from "vitest";

import {
  cutPage,
  getPageSize,
  goToPage,
  isLargeExport,
  listPageSize,
  normalizePageSize,
  pageAfterResize,
  pageSizes,
  pageWindow,
  pagingView,
  setPageSize,
} from "./paging";

afterEach(() => localStorage.removeItem("madar.list.pageSize"));

// The rule is madar-paging's (its vectors run in madar-shared, through this
// wasm too); these pin what the dashboard asks of it and the device's choice.
describe("the paging rule, through the wasm", () => {
  it("the sizes, and anything else is 25", () => {
    expect(pageSizes()).toEqual([10, 25, 50, 100, 200]);
    for (const s of pageSizes()) expect(normalizePageSize(s)).toBe(s);
    for (const junk of [0, -5, 20, 24, 500, 25.5, Number.NaN, "50", null, undefined]) expect(normalizePageSize(junk)).toBe(25);
  });

  it("the view: range, arrows, window", () => {
    expect(pagingView({ page: 2, size: 25, total: 1240 })).toEqual({
      page: 2, size: 25, page_count: 50, last_page: 50, from: 26, to: 50, total: 1240, has_prev: true, has_next: true, window: [1, 2, 3, 4, 5, 0, 50],
    });
    // A page past the end is the last page; an empty list is one empty page.
    expect(pagingView({ page: 80, size: 25, total: 1240 })).toMatchObject({ page: 50, from: 1226, to: 1240, has_next: false });
    expect(pagingView({ page: 3, size: 25, total: 0 })).toMatchObject({ page: 1, page_count: 1, from: 0, to: 0, window: [1] });
    // No total: what is known, and a gap while more rows exist.
    expect(pagingView({ page: 3, size: 25, shown: 25, hasMore: true })).toMatchObject({ page_count: null, total: null, from: 51, to: 75, last_page: 4, window: [1, 2, 3, 4, 0] });
    // The rows held so far, with more on the server.
    expect(pagingView({ page: 1, size: 25, total: 100, hasMore: true })).toMatchObject({ page_count: null, total: null, to: 25, last_page: 5, window: [1, 2, 3, 4, 5, 0] });
  });

  it("a resize keeps the first row; go to page clamps numbers and rejects the rest", () => {
    expect(pageAfterResize(3, 25, 50)).toBe(2);
    expect(pageAfterResize(3, 25, 10)).toBe(6);
    expect(goToPage("12", 50)).toBe(12);
    expect(goToPage("0", 50)).toBe(1);
    expect(goToPage("999", 50)).toBe(50);
    expect(goToPage("١٢", 50)).toBe(12);
    for (const junk of ["", "abc", "2.5", "-3", "1,240"]) expect(goToPage(junk, 50)).toBeNull();
  });

  it("an export of 10,000 rows or more is large", () => {
    expect(isLargeExport(9_999)).toBe(false);
    expect(isLargeExport(10_000)).toBe(true);
    expect(isLargeExport(48_200)).toBe(true);
  });
});

describe("the device's rows per page", () => {
  it("is 25 until chosen, then the choice; junk in storage is 25", () => {
    expect(getPageSize()).toBe(25);
    setPageSize(100);
    expect(getPageSize()).toBe(100);
    expect(localStorage.getItem("madar.list.pageSize")).toBe("100");
    localStorage.setItem("madar.list.pageSize", "37");
    expect(getPageSize()).toBe(25);
    localStorage.setItem("madar.list.pageSize", "lots");
    expect(getPageSize()).toBe(25);
  });

  it("a link's ?size= wins for that list; otherwise the device's", () => {
    setPageSize(50);
    expect(listPageSize({ page: 3 })).toBe(50);
    expect(listPageSize({ page: 3, size: 0 })).toBe(50);
    expect(listPageSize({ page: 3, size: 200 })).toBe(200);
    expect(listPageSize({ page: 3, size: 37 })).toBe(25);
  });
});

describe("a limit/offset endpoint that counts nothing", () => {
  it("asks for one row more than the page, and cuts it off", () => {
    expect(pageWindow(1, 25)).toEqual({ limit: 26, offset: 0 });
    expect(pageWindow(3, 50)).toEqual({ limit: 51, offset: 100 });
    const full = Array.from({ length: 26 }, (_, i) => i);
    expect(cutPage(full, 25)).toEqual({ rows: full.slice(0, 25), hasMore: true });
    expect(cutPage(full.slice(0, 25), 25)).toEqual({ rows: full.slice(0, 25), hasMore: false });
    expect(cutPage(undefined, 25)).toEqual({ rows: [], hasMore: false });
  });

  it("an endpoint that answers at most 200 rows: at 200 a page a full page means more may follow", () => {
    // Below the clamp nothing changes: the extra row is asked for and read.
    expect(pageWindow(2, 100, 200)).toEqual({ limit: 101, offset: 100 });
    expect(cutPage(Array.from({ length: 100 }), 100, 200).hasMore).toBe(false);
    expect(cutPage(Array.from({ length: 101 }), 100, 200)).toMatchObject({ hasMore: true });
    // At the clamp the 201st row cannot be asked for: no row past 200 is ever hidden.
    expect(pageWindow(1, 200, 200)).toEqual({ limit: 200, offset: 0 });
    expect(pageWindow(3, 200, 200)).toEqual({ limit: 200, offset: 400 });
    const full = Array.from({ length: 200 }, (_, i) => i);
    expect(cutPage(full, 200, 200)).toEqual({ rows: full, hasMore: true });
    expect(cutPage(full.slice(0, 199), 200, 200).hasMore).toBe(false);
    expect(cutPage([], 200, 200)).toEqual({ rows: [], hasMore: false });
  });
});
