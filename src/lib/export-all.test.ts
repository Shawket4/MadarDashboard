import { afterEach, describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";

import { EXPORT_REQUEST, ExportCancelled, ExportRun, RATE_WAIT, exportBreath, fetchAllByCursor, fetchAllPages, rateWaitMs, runExport } from "./export-all";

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
    const rows = await fetchAllPages(page, (r) => r);
    expect(rows).toHaveLength(1_234);
    expect(rows[1_233]).toBe(1_233);
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 500, 1_000]);
    // Its own page size, never the reader's rows per page.
    expect(page.mock.calls.every((c) => c[1] === 500)).toBe(true);
  });

  it("walks to an empty page when the endpoint counts nothing", async () => {
    const page = endpoint(1_000, 500, false);
    expect(await fetchAllPages(page, (r) => r)).toHaveLength(1_000);
    expect(page).toHaveBeenCalledTimes(3); // 500, 500, then the empty page
  });

  it("a server clamp costs requests, never rows", async () => {
    const page = endpoint(950, 200, true);
    expect(await fetchAllPages(page, (r) => r)).toHaveLength(950);
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 200, 400, 600, 800]);
  });

  it("several thousand rows over more than ten requests all arrive", async () => {
    const page = endpoint(6_300, 500, false);
    const rows = await fetchAllPages(page, (r) => r);
    expect(rows).toHaveLength(6_300);
    expect(new Set(rows).size).toBe(6_300);
    expect(page.mock.calls.length).toBeGreaterThan(10);
  });

  it("has no row cap: an export above the old 50,000 ceiling completes with every row", async () => {
    // Counted by the endpoint (the old refusal read the first page's total)…
    const counted = endpoint(50_001, 500, true);
    const rows = await fetchAllPages(counted, (r) => r);
    expect(rows).toHaveLength(50_001);
    expect(rows[50_000]).toBe(50_000);
    // …and uncounted, clamped to 200 a request: 1,253 requests, every row once.
    const blind = endpoint(250_400, 200, false);
    const all = await fetchAllPages(blind, (r) => r);
    expect(all).toHaveLength(250_400);
    expect(new Set(all).size).toBe(250_400);
    expect(blind).toHaveBeenCalledTimes(1_253);
  });

  // FDASH-U3: the walk pages a newest-first list; a row added at the top while it runs pushes every page
  // down by one, so the last row of one page comes again at the top of the next (a till's opening cash and
  // discrepancy written twice). Every walk names its rows' identity and keeps each once.
  it("a row a shifted page repeats is written once", async () => {
    let inserted = 0;
    const live = vi.fn(async (offset: number, limit: number) => {
      // 600 tills newest first; one more opens after the first page was read.
      const all = Array.from({ length: 600 + inserted }, (_, i) => ({ id: `t${600 + inserted - i}` }));
      const rows = all.slice(offset, offset + Math.min(limit, 500));
      inserted = 1;
      return { rows, total: all.length };
    });
    const rows = await fetchAllPages(live, (r) => r.id);
    expect(rows).toHaveLength(600);
    expect(new Set(rows.map((r) => r.id)).size).toBe(600);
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
    await runExport(run, () => fetchAllPages(endpoint(1_200, 500, true), (r) => r));
    expect(seen).toEqual([
      { rows: 500, total: 1_200 },
      { rows: 1_000, total: 1_200 },
      { rows: 1_200, total: 1_200 },
    ]);
    const blind = new ExportRun();
    await runExport(blind, () => fetchAllPages(endpoint(700, 500, false), (r) => r));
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
        saved(await fetchAllPages(page, (r) => r));
      }),
    ).rejects.toBeInstanceOf(ExportCancelled);
    expect(page).toHaveBeenCalledTimes(2);
    expect(saved).not.toHaveBeenCalled();
  });

  it("a walk outside any run still works (no panel, no progress)", async () => {
    expect(await fetchAllPages(endpoint(3, 500, true), (r) => r)).toEqual([0, 1, 2]);
  });

  it("keeps a row it already holds once, when the list shifts under the walk (sweep WEB-U14)", async () => {
    // Ordered by latest activity: "c3" ordered mid-walk and moved up a place,
    // so the second page starts with a row the first page already had.
    const pages = [
      [{ id: "c1" }, { id: "c2" }, { id: "c3" }],
      [{ id: "c3" }, { id: "c4" }],
      [],
    ];
    const page = vi.fn(async (offset: number) => ({ rows: pages[offset === 0 ? 0 : offset === 3 ? 1 : 2] }));
    const rows = await fetchAllPages(page, (r) => r.id);
    expect(rows.map((r) => r.id)).toEqual(["c1", "c2", "c3", "c4"]);
    // It still advances by what arrived, so nothing after the repeat is skipped.
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 3, 5]);
  });

  it("keeps rows that carry no id as they come", async () => {
    const page = vi.fn(async (offset: number) => ({ rows: offset === 0 ? [{ n: 1 }, { n: 1 }, 7, 7] : [] }));
    expect(await fetchAllPages(page, (r) => (r as { id?: unknown } | null)?.id)).toEqual([{ n: 1 }, { n: 1 }, 7, 7]);
  });
});

/** The API's 429, as axios raises it. */
const tooMany = (code: string | undefined, retryAfter?: string) => {
  const headers = new AxiosHeaders(retryAfter === undefined ? {} : { "retry-after": retryAfter });
  return new AxiosError("Too many requests", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 429,
    statusText: "Too Many Requests",
    headers,
    config: { headers: new AxiosHeaders() },
    data: code ? { code, error: "slow down" } : {},
  });
};

describe("a long walk paced by the server", () => {
  afterEach(() => vi.useRealTimers());

  it("reads how long the general limiter asks it to wait", () => {
    expect(rateWaitMs(tooMany("RATE_LIMITED", "3"))).toBe(3_000);
    // No header (a proxy stripped it, or CORS hid it): the fallback.
    expect(rateWaitMs(tooMany("RATE_LIMITED"))).toBe(RATE_WAIT.fallbackMs);
    expect(rateWaitMs(tooMany("RATE_LIMITED", "0"))).toBe(250);
    expect(rateWaitMs(tooMany("RATE_LIMITED", "900"))).toBe(RATE_WAIT.maxMs);
    // Too many separate exports in a minute stays a refusal; so does anything that is not a 429.
    expect(rateWaitMs(tooMany("EXPORT_RATE_LIMITED", "3"))).toBeNull();
    expect(rateWaitMs(new Error("boom"))).toBeNull();
  });

  it("waits out a 429 and asks for the same page again: every row arrives, none twice", async () => {
    vi.useFakeTimers();
    const serve = endpoint(2_300, 500, true);
    let refusals = 0;
    const page = vi.fn(async (offset: number, limit: number) => {
      // The third page is refused four times before it is served.
      if (offset === 1_000 && refusals < 4) {
        refusals += 1;
        throw tooMany("RATE_LIMITED", "2");
      }
      return serve(offset, limit);
    });
    const walk = fetchAllPages(page, (r) => r);
    await vi.advanceTimersByTimeAsync(10_000);
    const rows = await walk;
    expect(rows).toHaveLength(2_300);
    expect(new Set(rows).size).toBe(2_300);
    expect(refusals).toBe(4);
    expect(page.mock.calls.map((c) => c[0])).toEqual([0, 500, 1_000, 1_000, 1_000, 1_000, 1_000, 1_500, 2_000]);
  });

  it("“too many exports this minute” is still a refusal, at once", async () => {
    const page = vi.fn(async () => {
      throw tooMany("EXPORT_RATE_LIMITED");
    });
    await expect(fetchAllPages(page, (r) => r)).rejects.toMatchObject({ response: { status: 429 } });
    expect(page).toHaveBeenCalledTimes(1);
  });

  it("gives up on a page the server never serves, with the server's answer", async () => {
    vi.useFakeTimers();
    const page = vi.fn(async () => {
      throw tooMany("RATE_LIMITED", "1");
    });
    const walk = fetchAllPages(page, (r) => r);
    const failed = expect(walk).rejects.toMatchObject({ response: { status: 429 } });
    await vi.advanceTimersByTimeAsync(RATE_WAIT.tries * 1_000 + 1_000);
    await failed;
    expect(page).toHaveBeenCalledTimes(RATE_WAIT.tries + 1);
  });

  it("Cancel during a wait stops the walk at once", async () => {
    vi.useFakeTimers();
    const run = new ExportRun();
    const page = vi.fn(async () => {
      throw tooMany("RATE_LIMITED", "30");
    });
    const walk = runExport(run, () => fetchAllPages(page, (r) => r));
    const cancelled = expect(walk).rejects.toBeInstanceOf(ExportCancelled);
    await vi.advanceTimersByTimeAsync(100);
    run.cancel();
    await vi.advanceTimersByTimeAsync(0);
    await cancelled;
    expect(page).toHaveBeenCalledTimes(1);
  });
});

describe("building a long file", () => {
  it("a breath lets a cancelled export stop", async () => {
    const run = new ExportRun();
    await expect(
      runExport(run, async () => {
        await exportBreath();
        run.cancel();
        await exportBreath();
        throw new Error("built past a cancel");
      }),
    ).rejects.toBeInstanceOf(ExportCancelled);
    // Outside any run it is only a pause.
    await expect(exportBreath()).resolves.toBeUndefined();
  });
});

describe("fetchAllByCursor: a keyset walk, so a row leaving the list cannot push another out (review F6)", () => {
  type Row = { id: string; at: string };
  const rows = (n: number): Row[] =>
    Array.from({ length: n }, (_, i) => ({ id: `r-${String(i).padStart(4, "0")}`, at: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString() }));
  const cursorOf = (r: Row) => `${r.at},${r.id}`;
  /** A server that pages by `after` (keyset), clamping the limit at `cap`. */
  const keyset = (all: () => Row[], cap = 500) =>
    vi.fn(async (after: string | null, limit: number) => {
      const list = all();
      const from = after === null ? 0 : list.findIndex((r) => cursorOf(r) === after) + 1;
      return { rows: list.slice(from, from + Math.min(limit, cap)) };
    });

  it("asks from the start, then after the last row it received, to the end", async () => {
    const all = rows(1_234);
    const page = keyset(() => all);
    const out = await fetchAllByCursor(page, cursorOf);
    expect(out).toEqual(all);
    expect(page.mock.calls.map((c) => c[0])).toEqual([null, cursorOf(all[499]), cursorOf(all[999]), cursorOf(all[1_233])]);
  });

  it("a row that leaves the list mid-walk pushes nothing out (an offset walk skipped the boundary row)", async () => {
    let all = rows(1_000);
    const page = keyset(() => all);
    const leave = page.getMockImplementation()!;
    page.mockImplementation(async (after, limit) => {
      const answer = await leave(after, limit);
      // After the first page, a row already written leaves (merged, or joined loyalty during a non-members export).
      if (after === null) all = all.filter((r) => r.id !== "r-0100");
      return answer;
    });
    const out = await fetchAllByCursor(page, cursorOf);
    expect(out.map((r) => r.id)).toContain("r-0500");
    expect(out).toHaveLength(1_000);
  });

  it("follows a clamped page by what arrived, and still keeps a row once", async () => {
    const all = rows(450);
    const page = keyset(() => all, 200);
    expect(await fetchAllByCursor(page, cursorOf)).toHaveLength(450);
    expect(page).toHaveBeenCalledTimes(4); // 200, 200, 50, then the empty page
  });

  it("an older server that ignores `after` is walked by the offset it is also given", async () => {
    const all = rows(700);
    const page = vi.fn(async (_after: string | null, limit: number, offset: number) => ({ rows: all.slice(offset, offset + limit) }));
    expect(await fetchAllByCursor(page, cursorOf)).toEqual(all);
    expect(page.mock.calls.map((c) => c[2])).toEqual([0, 500, 700]);
  });

  it("a member merged away mid-walk does not cut the export short at the live total (review r2 S1)", async () => {
    // 401 members, newest first; the server clamps a page at 200 and counts `total` live on every page.
    let all = rows(401).reverse();
    const page = vi.fn(async (after: string | null, limit: number) => {
      // Descending keyset: the rows strictly below the cursor (the fixture's cursors sort as strings).
      const below = after === null ? all : all.filter((r) => cursorOf(r) < after);
      const answer = { rows: below.slice(0, Math.min(limit, 200)), total: all.length };
      // After the first page, one member it already read is merged into another card (its membership retires).
      if (after === null) all = all.filter((r) => r.id !== "r-0300");
      return answer;
    });
    const out = await fetchAllByCursor(page, cursorOf);
    expect(out).toHaveLength(401); // the 400 still there, plus the one read before it left
    expect(out.map((r) => r.id)).toContain("r-0000"); // the oldest member is in the file
  });

  it("stops rather than loop when a page brings nothing new", async () => {
    const all = rows(3);
    const page = vi.fn(async () => ({ rows: all }));
    expect(await fetchAllByCursor(page, cursorOf)).toEqual(all);
    expect(page).toHaveBeenCalledTimes(2);
  });
});
