/* eslint-disable */
// @ts-nocheck
import type { Step } from './step';

/**
 * One problem of a document.
 */
export interface Problem {
  /** Blocking problems refuse a save; the others are warnings. */
  blocking: boolean;
  /**
     * A stable code the clients word (`choices.problem.<code>` in both
     * dashboards' strings). See the list in the M3 brief.
     */
  code: string;
  /**
     * Where, as a path into the document: `name`, `options[2].name`,
     * `amount.step`, `used_on[0].sizes[1].max`, `prices[3].price`.
     */
  field: string;
  step: Step;
}
