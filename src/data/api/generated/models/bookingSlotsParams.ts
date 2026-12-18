/* eslint-disable */
// @ts-nocheck

export type BookingSlotsParams = {
  date: string;
  party_size: number;
  /**
   * The guest's own manage token when moving a booking: its own tables and
   * guests are left out of the count, so a move inside its current window
   * is offered. An unknown token is ignored. Additive (CUST-B9).
   */
  manage_token?: string;
};
