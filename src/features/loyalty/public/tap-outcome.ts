/**
 * What a tap came to, as the server says it.
 *
 * The tag's address (`/api/public/loyalty/tap/<code>`) always answers with a
 * redirect to `/tapped/<code>?r=<outcome>`; the page reads the outcome from
 * its own address and never asks for it again. Anything it does not know
 * reads as `off`: the page then says to show the card's code instead, which
 * is always true.
 */
export const TAP_OUTCOMES = ["sent", "waiting", "cooldown", "busy", "link", "offline", "off"] as const;
export type TapOutcome = (typeof TAP_OUTCOMES)[number];

/** The outcome in a location's search string (`?r=sent`). */
export function tapOutcome(search: string): TapOutcome {
  const r = new URLSearchParams(search).get("r");
  return (TAP_OUTCOMES as readonly string[]).includes(r ?? "") ? (r as TapOutcome) : "off";
}

/** A stand's code: 12 characters of `A-Z2-7` (`taps::new_code`). Anything else is no stand. */
export const isStandCode = (code: string): boolean => /^[A-Z2-7]{12}$/.test(code);
