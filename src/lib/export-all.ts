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
 * ## The ceiling is not negotiable, it is arithmetic
 *
 * ExcelJS builds the workbook in this tab. Somewhere in the tens of thousands
 * of rows that tab stops responding and shortly after it dies — and it dies
 * AFTER the user has waited through the whole download, which is the worst
 * possible moment to find out. So there is a hard stop, and hitting it is a
 * refusal BEFORE the work rather than a crash after it. "Narrow the range" is a
 * thing a person can act on; a hung tab is not.
 */
import { useSyncExternalStore } from "react";

import i18n from "@/i18n";
import { fmtNumber } from "@/lib/format";

/**
 * The most rows one file may carry. Roughly a 5–10 MB workbook and under a
 * minute of work in the tab; past it, neither of those stays true.
 */
const EXPORT_ROW_CEILING = 50_000;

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
 * INTENT rather than the requests — five files a minute — which only works if
 * the intent is declared. Pass this as the generated client's second argument.
 */
export const EXPORT_REQUEST = { headers: { "X-Madar-Export": "1" } } as const;

/** Raised when a dataset is too large to build in a browser tab. */
class ExportTooLargeError extends Error {
  constructor(public readonly rows: number) {
    super(
      i18n.t("export.tooLarge", {
        rows: fmtNumber(rows),
        max: fmtNumber(EXPORT_ROW_CEILING),
        defaultValue:
          "That is about {{rows}} rows, and a spreadsheet built in the browser tops out around {{max}}. Narrow the dates or the branch and try again.",
      }),
    );
    this.name = "ExportTooLargeError";
  }
}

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
 * Walk a paged endpoint to the end, honouring whatever filters the caller bakes
 * into `page`.
 *
 * `page` receives an offset and a limit and returns that slice, plus the total
 * where the endpoint reports one — which lets the refusal happen on the FIRST
 * request rather than after twenty of them.
 */
export async function fetchAllPages<T>(
  page: (offset: number, limit: number) => Promise<{ rows: T[]; total?: number }>,
): Promise<T[]> {
  const run = current;
  const out: T[] = [];
  let offset = 0;

  for (;;) {
    if (run?.cancelled) throw new ExportCancelled();
    const { rows, total } = await page(offset, PAGE);
    if (run?.cancelled) throw new ExportCancelled();
    if (total !== undefined && total > EXPORT_ROW_CEILING) {
      throw new ExportTooLargeError(total);
    }
    out.push(...rows);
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
    if (out.length > EXPORT_ROW_CEILING) throw new ExportTooLargeError(out.length);
    offset += rows.length;
  }
  return out;
}
