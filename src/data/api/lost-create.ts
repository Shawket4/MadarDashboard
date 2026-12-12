/**
 * A create whose answer was lost may have landed (sweep FDASH-F2; the Flutter dashboard's review S2).
 * The transport says "Couldn't confirm the save", re-reads the open pages and holds the same save once
 * (client.ts). A dialog that can recognise what it made looks for it:
 *
 * - found: the record, so the retry finishes it instead of making a second one;
 * - not there: `undefined`, and the hold is lifted, so the next Save makes it once;
 * - the look could not reach the server: `undefined` with the hold kept (the next Save is asked once).
 */
import { forgetUnconfirmedSave, isUnconfirmedSave, unconfirmedRecheckSettled, unconfirmedSaveSignature } from "./client";

/** How far before the attempt a record may be dated and still be the one it made (clocks differ). */
export const LOST_CREATE_SLACK_MS = 10 * 60_000;

export async function findLostCreate<T>(err: unknown, look: () => Promise<T | undefined>): Promise<T | undefined> {
  if (!isUnconfirmedSave(err)) return undefined;
  await unconfirmedRecheckSettled();
  let found: T | undefined;
  try {
    found = await look();
  } catch {
    return undefined;
  }
  forgetUnconfirmedSave(unconfirmedSaveSignature(err));
  return found;
}
