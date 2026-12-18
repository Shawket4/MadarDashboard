/* eslint-disable */
// @ts-nocheck
import type { ChoiceDoc } from './choiceDoc';
import type { ChoiceKind } from './choiceKind';
import type { TemplateKey } from './templateKey';

/**
 * One template as the editor offers it.
 */
export interface TemplateOffer {
  doc?: ChoiceDoc | null;
  /** It can be used here. */
  fits: boolean;
  key: TemplateKey;
  kind: ChoiceKind;
  /**
     * Why not, as a code the clients word (`choices.template.why.<code>`):
     * `no_milk_category`, `no_bean_category`, `drink_has_no_milk`,
     * `drink_has_no_beans`. Absent when it fits.
     * @nullable
     */
  reason?: string | null;
}
