/* eslint-disable */
// @ts-nocheck
import type { PreviewSheet } from './previewSheet';

/**
 * What the document will show.
 */
export interface PreviewSheets {
  /**
     * Sample receipt lines in the language asked for ("Oat +15.00",
     * "Sugar: Mazboot (1 tsp)", "Espresso 18.0 g"): one per active option
     * (list, at most 3) or the start amount (amount), written by the same
     * rule the sale writes its line names with ([`crate::dose::line_name`]).
     */
  receipt_lines?: string[];
  storefront: PreviewSheet;
  till: PreviewSheet;
}
