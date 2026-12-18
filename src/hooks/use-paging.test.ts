import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { UrlPaging } from "@/data/scope/use-list-filters";
import { getPageSize, setPageSize } from "@/lib/paging";

import { usePaging, useRowWindow } from "./use-paging";

// The hook is still mounted here, and it follows the stored size.
afterEach(() => act(() => setPageSize(25)));

describe("usePaging", () => {
  it("opens on page 1 at the default 25 rows", () => {
    const { result } = renderHook(() => usePaging());
    expect(result.current).toMatchObject({ page: 1, size: 25 });
  });

  it("a size change keeps the first visible row and is remembered for every list", () => {
    const a = renderHook(() => usePaging());
    act(() => a.result.current.setPage(3)); // rows 51–75
    act(() => a.result.current.setSize(50));
    expect(a.result.current).toMatchObject({ page: 2, size: 50 }); // rows 51–100
    expect(getPageSize()).toBe(50);
    // A second list, already on screen, follows; one opened later starts there.
    const b = renderHook(() => usePaging());
    expect(b.result.current).toMatchObject({ page: 1, size: 50 });
    act(() => b.result.current.setSize(10));
    expect(a.result.current.size).toBe(10);
  });

  it("a size that is not one of the five is the default", () => {
    const { result } = renderHook(() => usePaging());
    act(() => result.current.setSize(37));
    expect(result.current.size).toBe(25);
    expect(getPageSize()).toBe(25);
  });

  it("starts over when the filters change", () => {
    const { result, rerender } = renderHook(({ q }) => usePaging({ resetKey: q }), { initialProps: { q: "" } });
    act(() => result.current.setPage(4));
    rerender({ q: "sara" });
    expect(result.current.page).toBe(1);
  });

  it("URL-bound: the page is the URL's, and moving off page 1 writes the size beside it", () => {
    const set = vi.fn();
    const url = (page: number, size = 0): UrlPaging => ({ page, size, set });
    const { result, rerender } = renderHook(({ u }) => usePaging({ url: u }), { initialProps: { u: url(1) } });
    act(() => result.current.setPage(3));
    expect(set).toHaveBeenLastCalledWith({ page: 3, size: 25 });
    rerender({ u: url(3, 25) });
    expect(result.current).toMatchObject({ page: 3, size: 25 });
    // Back to page 1 leaves the size as the URL has it.
    act(() => result.current.setPage(1));
    expect(set).toHaveBeenLastCalledWith({ page: 1 });
  });

  it("URL-bound: a link's ?size= wins over the device's choice, and a pick replaces both", () => {
    setPageSize(100);
    const set = vi.fn();
    const { result } = renderHook(() => usePaging({ url: { page: 3, size: 25, set } }));
    expect(result.current.size).toBe(25);
    act(() => result.current.setSize(50));
    expect(set).toHaveBeenLastCalledWith({ page: 2, size: 50 });
    expect(getPageSize()).toBe(50);
  });

  it("URL-bound: a junk ?size= is the default", () => {
    const { result } = renderHook(() => usePaging({ url: { page: 1, size: 37, set: vi.fn() } }));
    expect(result.current.size).toBe(25);
  });
});

describe("useRowWindow", () => {
  it("widens a step at a time, up to the ceiling", () => {
    const { result } = renderHook(() => useRowWindow({ resetKey: "", step: 50, max: 120 }));
    expect(result.current.limit).toBe(50);
    expect(result.current.more(50, false).hasMore).toBe(true);
    expect(result.current.more(49, false).hasMore).toBe(false);
    act(() => result.current.more(50, false).onMore());
    expect(result.current.limit).toBe(100);
    act(() => result.current.more(100, false).onMore());
    expect(result.current.limit).toBe(120);
    expect(result.current.more(120, true)).toMatchObject({ hasMore: false, loading: true });
  });

  it("starts over when the filters change", () => {
    const { result, rerender } = renderHook(({ q }) => useRowWindow({ resetKey: q, step: 50, max: 500 }), {
      initialProps: { q: "" },
    });
    act(() => result.current.more(50, false).onMore());
    expect(result.current.limit).toBe(100);
    rerender({ q: "sara" });
    expect(result.current.limit).toBe(50);
  });
});
