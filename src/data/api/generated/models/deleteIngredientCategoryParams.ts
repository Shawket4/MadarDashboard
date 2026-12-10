/* eslint-disable */
// @ts-nocheck

export type DeleteIngredientCategoryParams = {
  /**
   * Category that ingredients in the deleted one move to. Required when the
   * category still has ingredients.
   */
  reassign_to?: string;
};
