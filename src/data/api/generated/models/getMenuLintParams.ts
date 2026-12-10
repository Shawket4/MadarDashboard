/* eslint-disable */
// @ts-nocheck

export type GetMenuLintParams = {
  /** Organization to lint. */
  org_id: string;
  /**
   * Only findings about this modifier group (for the group editor).
   * @nullable
   */
  group_id?: string | null;
};
