/* eslint-disable */
// @ts-nocheck

/**
 * Where a finished good stands against its shelf life.
 */
export type AgeState = typeof AgeState[keyof typeof AgeState];


export const AgeState = {
  fresh: 'fresh',
  expiring_today: 'expiring_today',
  expired: 'expired',
} as const;
