/* eslint-disable */
// @ts-nocheck

/**
 * What the owner needs beside the reason (additive, sweep 2026-12-11):
 * `bill_mismatch` both totals and why; `settled_twice` both tills and the
 * amount; `approved_offline` the approver and the figures;
 * `author_not_on_device` who the op named and the device; `discarded`
 * the op, its amount and whose approval; `pin_wrong_branch` the attempts.
 * `{}` when there is nothing more to say.
 */
export type ReplayFlagDetails = { [key: string]: unknown };
