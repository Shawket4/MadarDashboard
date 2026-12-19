/* eslint-disable */
// @ts-nocheck

/**
 * A due-schedule group. Weeks start Saturday (madar-time `week_start`).
 */
export type DueGroup = typeof DueGroup[keyof typeof DueGroup];


export const DueGroup = {
  overdue: 'overdue',
  this_week: 'this_week',
  next_week: 'next_week',
  later: 'later',
} as const;
