/* eslint-disable */
// @ts-nocheck
import type { CreateMenuItemRequestDescriptionTranslations } from './createMenuItemRequestDescriptionTranslations';
import type { CreateMenuItemRequestNameTranslations } from './createMenuItemRequestNameTranslations';

export interface CreateMenuItemRequest {
  base_price: number;
  category_id: string;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /** @nullable */
  description?: string | null;
  /** @nullable */
  description_translations?: CreateMenuItemRequestDescriptionTranslations;
  /** @nullable */
  image_url?: string | null;
  name: string;
  /** @nullable */
  name_translations?: CreateMenuItemRequestNameTranslations;
  org_id: string;
}
