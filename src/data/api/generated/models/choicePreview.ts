/* eslint-disable */
// @ts-nocheck
import type { PreviewSheets } from './previewSheets';
import type { Problem } from './problem';
import type { StockSampleLine } from './stockSampleLine';

/**
 * What `POST /choices/preview` answers. Nothing was written.
 */
export interface ChoicePreview {
  problems: Problem[];
  sheets: PreviewSheets;
  stock_sample: StockSampleLine[];
}
