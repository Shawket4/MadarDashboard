/* eslint-disable */
// @ts-nocheck
import type { PreviewDose } from './previewDose';

export interface PreviewRequest {
  /**
     * Price and cost as at this branch; absent = catalogue / org-level cost.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The doses dialled: a dose group's option and the amount, as a teller
     * would dial it (held to the size's range like a sale). A dose not named
     * is made at the size's starting amount, as a sale that says nothing is.
     */
  doses?: PreviewDose[];
  /** Chosen modifier options, including item-private optional-field ids. */
  option_ids?: string[];
  quantity?: number;
  /**
     * `takeaway` (default) | `dine_in`.
     * @nullable
     */
  service_mode?: string | null;
  /**
     * Size to price and deduct; absent = the order path's default (base price,
     * first size's recipe).
     * @nullable
     */
  size_label?: string | null;
}
