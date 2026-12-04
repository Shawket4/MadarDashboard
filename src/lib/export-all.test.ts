import { describe, expect, it, vi } from "vitest";

import { EXPORT_REQUEST, ExportCancelled, ExportRun, fetchAllPages, runExport } from "./export-all";

/** An endpoint over `total` rows that clamps `limit` to `cap`, as the server's do. */
const endpoint = (total: number, cap: number, withTotal: boolean) =>
  vi.fn(async (offset: number, limit: number) => {
    const take = Math.min(limit, cap);
    const rows = Array.from({ length: Math.max(0, Math.min(take, total - offset)) }, (_, i) => offset + i);
    return withTotal ? { rows, total } : { rows };
  });

describe("fetchAllPages: an export is every row matching the filters", () => {
  it("walks 500 at a time to the end, with a total", async () => {
    const page = endpoint(1_234, 500, true);
    const rows = await fetchAllPages(page);
    expect(rows).toHaveLength(1_234);
    expect(rows[1_233]).toBe(1_233);
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 500, 1_000]);
    // Its own page size, never the reader's rows per page.
    expect(page.mock.calls.every((c) => c[1] === 500)).toBe(true);
  });

  it("walks to an empty page when the endpoint counts nothing", async () => {
    const page = endpoint(1_000, 500, false);
    expect(await fetchAllPages(page)).toHaveLength(1_000);
    expect(page).toHaveBeenCalledTimes(3); // 500, 500, then the empty page
  });

  it("a server clamp costs requests, never rows", async () => {
    const page = endpoint(950, 200, true);
    expect(await fetchAllPages(page)).toHaveLength(950);
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 200, 400, 600, 800]);
  });

  it("several thousand rows over more than ten requests all arrive", async () => {
    const page = endpoint(6_300, 500, false);
    const rows = await fetchAllPages(page);
    expect(rows).toHaveLength(6_300);
    expect(new Set(rows).size).toBe(6_300);
    expect(page.mock.calls.length).toBeGreaterThan(10);
  });

  it("refuses past the tab's ceiling before the work, on the first page's total", async () => {
    const page = endpoint(50_001, 500, true);
    await expect(fetchAllPages(page)).rejects.toThrow(/50,000/);
    expect(page).toHaveBeenCalledTimes(1);
  });

  it("marks its reads as one export", () => {
    expect(EXPORT_REQUEST.headers["X-Madar-Export"]).toBe("1");
  });
});

describe("an export in flight", () => {
  it("reports the rows gathered, and the total where known", async () => {
    const run = new ExportRun();
    const seen: unknown[] = [];
    run.subscribe(() => seen.push(run.progress()));
    await runExport(run, () => fetchAllPages(endpoint(1_200, 500, true)));
    expect(seen).toEqual([
      { rows: 500, total: 1_200 },
      { rows: 1_000, total: 1_200 },
      { rows: 1_200, total: 1_200 },
    ]);
    const blind = new ExportRun();
    await runExport(blind, () => fetchAllPages(endpoint(700, 500, false)));
    expect(blind.progress()).toEqual({ rows: 700 });
  });

  it("stops at the next page when cancelled, and saves nothing", async () => {
    const run = new ExportRun();
    const page = endpoint(5_000, 500, true);
    const saved = vi.fn();
    run.subscribe(() => {
      if ((run.progress()?.rows ?? 0) >= 1_000) run.cancel();
    });
    await expect(
      runExport(run, async () => {
        saved(await fetchAllPages(page));
      }),
    ).rejects.toBeInstanceOf(ExportCancelled);
    expect(page).toHaveBeenCalledTimes(2);
    expect(saved).not.toHaveBeenCalled();
  });

  it("a walk outside any run still works (no panel, no progress)", async () => {
    expect(await fetchAllPages(endpoint(3, 500, true))).toEqual([0, 1, 2]);
  });
});
