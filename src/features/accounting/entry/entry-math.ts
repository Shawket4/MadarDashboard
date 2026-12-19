/** The manual entry grid's arithmetic: one side per line, running totals, the balance check. All money is piastres. */

export interface EntryRow {
  key: number;
  account_id: string | null;
  debit: number | null;
  credit: number | null;
  branch_id: string | null;
  supplier_id: string | null;
  label: string;
}

export const blankRow = (key: number): EntryRow => ({ key, account_id: null, debit: null, credit: null, branch_id: null, supplier_id: null, label: "" });

/** Typing a debit clears the credit, and the other way round; clearing a side leaves the other alone. */
export function withDebit(row: EntryRow, v: number | null): EntryRow {
  return { ...row, debit: v, credit: v !== null && v > 0 ? null : row.credit };
}
export function withCredit(row: EntryRow, v: number | null): EntryRow {
  return { ...row, credit: v, debit: v !== null && v > 0 ? null : row.debit };
}

export const amountOf = (r: EntryRow): number => (r.debit ?? 0) + (r.credit ?? 0);
/** A line the server will take: an account and an amount on exactly one side. */
export const isUsable = (r: EntryRow): boolean => r.account_id !== null && amountOf(r) > 0;
/** A line nobody has touched (dropped on save). */
export const isBlank = (r: EntryRow): boolean => r.account_id === null && !(r.debit ?? 0) && !(r.credit ?? 0) && r.label.trim() === "";

export interface Totals {
  debit: number;
  credit: number;
  /** debit − credit: positive when debits are ahead. */
  diff: number;
  balanced: boolean;
}

export function totals(rows: EntryRow[]): Totals {
  let debit = 0;
  let credit = 0;
  for (const r of rows) {
    debit += r.debit ?? 0;
    credit += r.credit ?? 0;
  }
  const diff = debit - credit;
  // Balanced means something to post: at least two usable lines and equal sides.
  return { debit, credit, diff, balanced: diff === 0 && debit > 0 && rows.filter(isUsable).length >= 2 };
}

/** The wire lines: untouched lines dropped, one side only, blanks as null. */
export function toLineInputs(rows: EntryRow[]) {
  return rows
    .filter((r) => !isBlank(r))
    .map((r) => ({
      account_id: r.account_id as string,
      ...(r.debit && r.debit > 0 ? { debit: r.debit } : { credit: r.credit ?? 0 }),
      branch_id: r.branch_id,
      supplier_id: r.supplier_id,
      label: r.label.trim() === "" ? null : r.label.trim(),
    }));
}

/**
 * Fill the line that closes the entry onto `accountId` (the opening-balance
 * equity account): an existing line on that account takes the difference, else
 * the first empty line, else a new one. Does nothing when already balanced.
 */
export function fillBalancingLine(rows: EntryRow[], accountId: string, nextKey: () => number): EntryRow[] {
  const mine = rows.filter((r) => r.account_id === accountId);
  // The difference without the line that is about to be rewritten.
  const rest = totals(rows.filter((r) => r.account_id !== accountId));
  const gap = rest.debit - rest.credit;
  if (gap === 0) return rows;
  const fill = (r: EntryRow): EntryRow => ({ ...r, account_id: accountId, debit: gap < 0 ? -gap : null, credit: gap > 0 ? gap : null });
  if (mine.length > 0) return rows.map((r) => (r === mine[0] ? fill(r) : r));
  const emptyAt = rows.findIndex(isBlank);
  if (emptyAt >= 0) return rows.map((r, i) => (i === emptyAt ? fill(r) : r));
  return [...rows, fill(blankRow(nextKey()))];
}

/** `YYYY-MM-DD` minus one day (the opening entry sits the day before the start). */
export function dayBefore(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}
