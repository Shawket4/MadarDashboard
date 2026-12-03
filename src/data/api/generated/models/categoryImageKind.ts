/* eslint-disable */
// @ts-nocheck
import type { CategoryImageKindNameTranslations } from './categoryImageKindNameTranslations';

/**
 * One kind of the built-in catalogue.
 */
export interface CategoryImageKind {
  /** Where its art is (an SVG in one ink, meant to be tinted). */
  image_url: string;
  /** Stable. What `PUT /categories/{id}/image` takes. */
  key: string;
  /** The kind's English name. */
  name: string;
  /** Its name by language (`en`, `ar`). */
  name_translations: CategoryImageKindNameTranslations;
}
