/* eslint-disable */
// @ts-nocheck
import type { CreateDiscountRequestNameTranslations } from './createDiscountRequestNameTranslations';

export interface CreateDiscountRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  dtype: string;
  /** @nullable */
  is_active?: boolean | null;
  name: string;
  /** @nullable */
  name_translations?: CreateDiscountRequestNameTranslations;
  org_id: string;
  value: number;
}
