/* eslint-disable */
// @ts-nocheck

/**
 * One row of a sheet: an option (list) or a level chip (amount).
 */
export interface PreviewRow {
  /**
     * A level's amount, real units.
     * @nullable
     */
  amount?: number | null;
  /** In the language asked for (Arabic name when there is one and `ar`). */
  label: string;
  /**
     * The option id (list) or absent (a level).
     * @nullable
     */
  option_id?: string | null;
  /**
     * What it adds to the line, piastres (a list option's price; for a
     * `replace` choice the price before the drink's own is taken off).
     * Absent for a level.
     * @nullable
     */
  price?: number | null;
}
