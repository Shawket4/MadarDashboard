/* eslint-disable */
// @ts-nocheck

/**
 * One ingredient line of an option's recipe (or of the amount's unit).
 */
export interface RecipeLine {
  ingredient_id: string;
  /** In the ingredient's own unit (`recipe_lines.quantity`). */
  quantity: number;
  /**
     * The size this line is for; absent = every size without a line of its
     * own (`recipe_lines.size_label`).
     * @nullable
     */
  size_label?: string | null;
}
