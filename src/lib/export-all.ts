/**
 * Pulling a whole filtered dataset into the browser, for an export.
 *
 * Every spreadsheet this app produces is built HERE, in the tab, by ExcelJS —
 * there is no server-side export and there should not be one. What that costs
 * is that the data has to arrive first, and a list page holds one page of it.
 * Exporting what happens to be on screen is the bug this exists to prevent: a
 * filter says "March, Maadi branch" and the file says "the first hundred rows
 * of March, Maadi branch", which is worse than no file because nothing about it
 * looks wrong.
 *
 * So an export re-runs the page's own query with the page's own filters, walks
 * it to the end, and hands back everything. The rule (owner, 2026-12-04): an
 * export is every row matching the filters; the page on screen and the rows
 * per page never apply to it, and the walk's own page size (`PAGE`) is not the
 * reader's choice.
 *
 * A large export (madar-paging `is_large_export`) is confirmed before it
 * starts, never refused, where the row count is known up front (the Export
 * panel); while a walk runs, the panel shows its progress and can cancel it
 * (`ExportRun`).
 *
 * ## No row cap (owner, 2026-12-04)
 *
 * "The exports should be all with a warning popup, not flat out capped." An
 * export is never refused, stopped early or cut short because of how many
 * rows it has: the large-export confirmation is the only gate, and after
 * "Export anyway" every row is written, however many there are. (Until then a
 * walk above 50,000 rows was refused here.) What keeps a very large export
 * workable instead: the walk reports its progress and can be cancelled, it
 * waits out the server's pacing rather than failing (`RATE_WAIT`), the file is
 * built in slices that let the tab breathe (`exportBreath`), a workbook sheet
 * past Excel's 1,048,576 rows continues on further sheets (`lib/excel`), and
 * a CSV has no limit at all. The rows are held in memory once, as they
 * arrived; nothing here copies them.
 */
import { useSyncExternalStore } from "react";
import { AxiosError } from "axios";

/**
 * How many rows to ask for per request while walking.
 *
 * A ceiling on the ask, not a promise about the answer: endpoints clamp this
 * to their own maximum and the walk copes — see the loop.
 */
const PAGE = 500;

/**
 * Marks a read as part of an export, so the API counts it as one.
 *
 * An export is dozens of requests for one file. The backend throttles the
 * INTENT rather than the requests — ten files a minute — which only works if
 * the intent is declared. Pass this as the generated client's second argument.
 */
export const EXPORT_REQUEST = { headers: { "X-Madar-Export": "1" } } as const;

/** Raised inside a walk the person cancelled: nothing is saved, and it is not a failure. */
export class ExportCancelled extends Error {
  constructor() {
    super("Export cancelled");
    this.name = "ExportCancelled";
  }
}

// ── One export, running ──────────────────────────────────────────────────────

/** How far a walk has got: rows gathered, and the total where the endpoint reports one. */
export interface ExportProgress {
  rows: number;
  total?: number;
}

/**
 * One export in flight, started by the Export panel: every `fetchAllPages`
 * called while it runs reports its progress here and stops at the next page
 * once it is cancelled.
 */
export class ExportRun {
  private readonly controller = new AbortController();
  private readonly listeners = new Set<() => void>();
  private state: ExportProgress | null = null;

  get cancelled(): boolean {
    return this.controller.signal.aborted;
  }
  /** Stop at the next page; the walk throws `ExportCancelled`. */
  cancel = (): void => {
    if (this.cancelled) return;
    this.controller.abort();
    this.listeners.forEach((l) => l());
  };
  /** `null` until a walk has read its first page (a single-request export never reports). */
  progress = (): ExportProgress | null => this.state;
  report(rows: number, total?: number): void {
    this.state = total === undefined ? { rows } : { rows, total };
    this.listeners.forEach((l) => l());
  }
  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
}

let current: ExportRun | null = null;

/**
 * Run `work` (an export handler) as one export: the walks it starts report to
 * `run` and obey its cancel. Rejects with `ExportCancelled` when cancelled.
 */
export async function runExport<T>(run: ExportRun, work: () => T | Promise<T>): Promise<T> {
  current = run;
  try {
    const result = await work();
    // A handler that swallowed the cancel (or whose last request raced it) still wrote nothing worth keeping.
    if (run.cancelled) throw new ExportCancelled();
    return result;
  } finally {
    if (current === run) current = null;
  }
}

const noProgress = () => null;
const noSubscribe = () => () => {};

/** A run's progress, re-rendering as its walk advances. */
export const useExportProgress = (run: ExportRun | null): ExportProgress | null =>
  useSyncExternalStore(run ? run.subscribe : noSubscribe, run ? run.progress : noProgress, run ? run.progress : noProgress);

/**
 * The server pacing a long walk. Past an export's free pages (MadarRust
 * `rate_limit` `EXPORT_MAX_PAGES`) each page is an ordinary request, and when
 * the person's general allowance is spent the answer is a 429 `RATE_LIMITED`
 * with `Retry-After`: the walk waits that long and asks again, so a very large
 * export finishes slower rather than failing. Only that 429: "too many exports
 * in a minute" (`EXPORT_RATE_LIMITED`) is the throttle on separate exports and
 * stays a refusal.
 */
export const RATE_WAIT = {
  /** Waited when the answer names no `Retry-After` (a proxy stripped it). */
  fallbackMs: 2_000,
  /** The longest single wait. */
  maxMs: 30_000,
  /** Waits in a row on ONE page before the walk gives up and reports the 429. */
  tries: 20,
};

/** How long a 429 from the general limiter asks the walk to wait; `null` for anything else. */
export const rateWaitMs = (e: unknown): number | null => {
  if (!(e instanceof AxiosError) || e.response?.status !== 429) return null;
  const code = (e.response.data as { code?: unknown } | undefined)?.code;
  if (code === "EXPORT_RATE_LIMITED") return null;
  const header: unknown = e.response.headers?.["retry-after"];
  const seconds = Number(header);
  const ms = header != null && header !== "" && Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : RATE_WAIT.fallbackMs;
  return Math.min(Math.max(ms, 250), RATE_WAIT.maxMs);
};

/** Wait `ms`, waking at once when the run is cancelled. */
const pause = (ms: number, run: ExportRun | null): Promise<void> =>
  new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      stop?.();
      resolve();
    };
    const timer = setTimeout(done, ms);
    const stop = run?.subscribe(() => {
      if (run.cancelled) done();
    });
  });

/**
 * A pause in a long piece of in-tab work (building a file of many rows): the
 * tab paints, a click on Cancel lands, and a cancelled export stops here.
 * Callers await it every few thousand rows, never per row.
 */
export async function exportBreath(): Promise<void> {
  const run = current;
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  if (run?.cancelled) throw new ExportCancelled();
}

/** One page, waiting out the server's export rate limit as it asks (`rateWaitMs`). */
async function askPage<A>(run: ExportRun | null, ask: () => Promise<A>): Promise<A> {
  for (let waits = 0; ; waits++) {
    try {
      return await ask();
    } catch (e) {
      const wait = rateWaitMs(e);
      if (wait === null || waits >= RATE_WAIT.tries) throw e;
      await pause(wait, run);
      if (run?.cancelled) throw new ExportCancelled();
    }
  }
}

/**
 * Add `rows` to `out`, dropping a row whose `id` the walk already holds: one
 * that moves up while the walk runs (a customer who orders mid-export) used to
 * be written twice (sweep WEB-U14). Rows without an id are kept as they come.
 * Answers how many were added.
 */
function keepNew<T>(out: T[], seen: Set<unknown>, rows: T[]): number {
  let added = 0;
  // A loop, not `push(...rows)`: a page of any size, with no argument limit.
  for (const row of rows) {
    const id = row && typeof row === "object" ? (row as { id?: unknown }).id : undefined;
    if (id !== undefined && id !== null) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    out.push(row);
    added++;
  }
  return added;
}

/**
 * Walk a paged endpoint to the end, honouring whatever filters the caller bakes
 * into `page`.
 *
 * `page` receives an offset and a limit and returns that slice, plus the total
 * where the endpoint reports one (the walk's progress reads "of N" with it).
 * There is no row cap: the walk ends when the endpoint has no more rows.
 *
 * An offset walk can still lose a row: one that LEAVES the list behind the
 * walk shifts every later row up, and the row at the page boundary is never
 * read. Where the endpoint offers a keyset (`after`), use `fetchAllByCursor`.
 */
export async function fetchAllPages<T>(
  page: (offset: number, limit: number) => Promise<{ rows: T[]; total?: number }>,
  /**
   * A row's identity. Lists are walked by offset, newest first: a row added at the top while the walk
   * runs pushes every page down by one, and the last row of one page comes again at the top of the next.
   * Each row is kept once (FDASH-U3); required, so no walk forgets it.
   */
  idOf: (row: T) => unknown,
): Promise<T[]> {
  const run = current;
  const out: T[] = [];
  const seen = new Set<unknown>();
  let offset = 0;

  for (;;) {
    if (run?.cancelled) throw new ExportCancelled();
    const { rows, total } = await askPage(run, () => page(offset, PAGE));
    if (run?.cancelled) throw new ExportCancelled();
    // A loop, not `push(...rows)`: a page of any size, with no argument limit.
    // A row whose identity is null or undefined is kept as it comes (WEB-U14).
    for (const row of rows) {
      const id = idOf(row);
      if (id !== undefined && id !== null) {
        if (seen.has(id)) continue;
        seen.add(id);
      }
      out.push(row);
    }
    run?.report(out.length, total);

    // Stop on an EMPTY page, never on a short one, and advance by what
    // actually arrived rather than by what was asked for.
    //
    // Endpoints clamp `limit` — the members list at 200, some inventory reads
    // at 1000, and there is no reason to think that set is closed. Asking for
    // 500 and treating 200 as "that's the end" would have exported the first
    // two hundred members of a programme and said nothing about the rest. A
    // clamp should cost an extra request, not the data.
    if (rows.length === 0) break;
    if (total !== undefined && out.length >= total) break;
    offset += rows.length;
  }
  return out;
}

/**
 * Walk an endpoint that pages by a keyset cursor (`after`: the position of the
 * last row received, `cursorOf(row)`), to the end (review F6).
 *
 * Each page continues after the last row read, so a row that leaves the list
 * mid-walk (merged, erased, a member joining during a non-members export) can
 * no longer push another out of the file, as it could with offsets. `page` is
 * given the offset too (what has arrived so far): a server that predates the
 * cursor ignores `after` and walks by it, as before. Rows are kept once by
 * `id`; it stops on an empty page or on a page that brings nothing new.
 *
 * `total` drives the progress bar only, never the stop (review r2 S1): it is
 * counted live on every page, while `out` also holds rows read before they
 * left (a member merged into another card), so stopping at it could drop the
 * last rows of the list. On an older server it costs at most one more request.
 */
export async function fetchAllByCursor<T>(
  page: (after: string | null, limit: number, offset: number) => Promise<{ rows: T[]; total?: number }>,
  cursorOf: (row: T) => string,
): Promise<T[]> {
  const run = current;
  const out: T[] = [];
  const seen = new Set<unknown>();
  let after: string | null = null;
  let offset = 0;

  for (;;) {
    if (run?.cancelled) throw new ExportCancelled();
    const { rows, total } = await askPage(run, () => page(after, PAGE, offset));
    if (run?.cancelled) throw new ExportCancelled();
    const added = keepNew(out, seen, rows);
    run?.report(out.length, total);

    if (rows.length === 0 || added === 0) break;
    after = cursorOf(rows[rows.length - 1]);
    offset += rows.length;
  }
  return out;
}
