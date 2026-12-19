/* eslint-disable */
// @ts-nocheck

/**
 * What a till shows the moment a teller closes it (Release D, A1). The
 * organisation sets it (`organizations.till_close_report`); a branch may
 * override it (`branches.till_close_report`, NULL follows) and so may a
 * person (`users.till_close_report`, NULL follows the branch). `hide` shows
 * "Till closed" and the teller's own count only. Resolved in SQL as
 * `COALESCE(b.till_close_report, o.till_close_report)`.
 */
export type TillCloseReport = typeof TillCloseReport[keyof typeof TillCloseReport];


export const TillCloseReport = {
  show: 'show',
  hide: 'hide',
} as const;
