/* eslint-disable */
// @ts-nocheck

export type ListChoicesParams = {
  /**
   * Required of a super admin; an org user's own org is read from the token.
   * @nullable
   */
  org_id?: string | null;
  /**
   * Also list this drink's private choices.
   * @nullable
   */
  item_id?: string | null;
};
