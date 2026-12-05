/* eslint-disable */
// @ts-nocheck

export interface PreviewDeduction {
  category_slug: string;
  /** @nullable */
  ingredient_id?: string | null;
  name: string;
  /**
     * `swapped from X` | `follows the chosen X` | `skipped on dine-in` |
     * `removed by X` (an option took the recipe line out).
     * @nullable
     */
  note?: string | null;
  quantity: number;
  /** Shown but not deducted (dine-in packaging, or taken out by an option). */
  skipped: boolean;
  /** `recipe` | `swap` | `option` | `packaging`. */
  source: string;
  unit: string;
}
