/* eslint-disable */
// @ts-nocheck

/**
 * When a term line falls due: N days after the document date; the end of its month plus N days; or day N of the next month.
 */
export type DueMode = typeof DueMode[keyof typeof DueMode];


export const DueMode = {
  days_after: 'days_after',
  end_of_month_plus: 'end_of_month_plus',
  day_of_next_month: 'day_of_next_month',
} as const;
