/* eslint-disable */
// @ts-nocheck

/**
 * When a till asks "Who's serving?" (owner, 2026-12-09). The organisation
 * sets it (`organizations.serve_pick`); a branch may override it
 * (`branches.serve_pick`, NULL inherits). Resolved in SQL as
 * `COALESCE(b.serve_pick, o.serve_pick)` wherever a branch is read.
 */
export type ServePick = typeof ServePick[keyof typeof ServePick];


export const ServePick = {
  off: 'off',
  at_charge: 'at_charge',
  at_handover: 'at_handover',
} as const;
