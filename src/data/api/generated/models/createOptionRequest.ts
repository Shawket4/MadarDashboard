/* eslint-disable */
// @ts-nocheck

export interface CreateOptionRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  is_active?: boolean;
  is_default?: boolean;
  name: string;
  name_translations?: unknown;
  price: number;
  /**
     * The ingredient this option takes out of the drink (same org).
     * @nullable
     */
  removes_ingredient_id?: string | null;
  /** @nullable */
  replaces_ingredient_id?: string | null;
}
