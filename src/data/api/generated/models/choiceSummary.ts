/* eslint-disable */
// @ts-nocheck
import type { ChoiceKind } from './choiceKind';
import type { StockEffect } from './stockEffect';
import type { TemplateKey } from './templateKey';

/**
 * One row of the choices list.
 */
export interface ChoiceSummary {
  effect: StockEffect;
  id: string;
  is_active: boolean;
  kind: ChoiceKind;
  /** A drink's private "Options" set from before choices. */
  legacy_private: boolean;
  name: string;
  /** @nullable */
  name_ar?: string | null;
  /** Live options (a dose has its one unit option). */
  option_count: number;
  /**
     * The drink it is private to (a choice made on a drink's page).
     * @nullable
     */
  owner_item_id?: string | null;
  /** An option of it has been sold: its kind is fixed. */
  sold: boolean;
  template?: TemplateKey | null;
  /**
     * The type old tills see.
     * @nullable
     */
  till_type?: string | null;
  /** Drinks it is on. */
  used_on_count: number;
}
