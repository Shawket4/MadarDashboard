/* eslint-disable */
// @ts-nocheck

/**
 * How a difference (received − sent) on a closed transfer is settled.
 */
export type DifferenceResolution = typeof DifferenceResolution[keyof typeof DifferenceResolution];


export const DifferenceResolution = {
  loss: 'loss',
  resend: 'resend',
  not_sent: 'not_sent',
  sender_correction: 'sender_correction',
  keep: 'keep',
} as const;
