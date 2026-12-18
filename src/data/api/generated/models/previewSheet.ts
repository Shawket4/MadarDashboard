/* eslint-disable */
// @ts-nocheck
import type { PreviewDial } from './previewDial';
import type { PreviewRow } from './previewRow';

/**
 * One sheet (the till's or the storefront's).
 */
export interface PreviewSheet {
  /**
     * `pick_exactly_one` | `pick_one_at_most` | `pick_any` | `pick_between`
     * | `pick_at_least` | `amount_dial`: the clients word it
     * (`choices.preview.caption.<code>`, with `{min}` / `{max}`).
     */
  caption: string;
  dial?: PreviewDial | null;
  /** @nullable */
  max?: number | null;
  /** @nullable */
  min?: number | null;
  required: boolean;
  /** List: the active options, in order. Amount: the levels as chips. */
  rows?: PreviewRow[];
  title: string;
}
