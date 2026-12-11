/* eslint-disable */
// @ts-nocheck
import type { WaitingTap } from './waitingTap';

export interface TapLinkResult {
  /**
     * This browser is now linked. `false`: the phone is proved but holds no
     * card at this shop yet; send them to the join page.
     */
  linked: boolean;
  /** @nullable */
  name?: string | null;
  tap?: WaitingTap | null;
}
