/* eslint-disable */
// @ts-nocheck

/**
 * One match: what the customer reads and where the pin goes.
 */
export interface Place {
  /** The geocoder's full name for the place, in the asked language. */
  label: string;
  /** WGS-84 latitude. */
  lat: number;
  /** WGS-84 longitude. */
  lng: number;
}
