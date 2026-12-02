/**
 * When the phones' sticky call-to-action bar shows: once the first screen has gone, never
 * from the closing band down (the band and the footer carry their own), and never while a
 * page's own call to action is on screen (the pricing pick, a band): never two at once. Pure.
 */
export interface StickyFacts {
  /** The page's first section is still on screen. */
  heroVisible: boolean;
  /** The closing band has come up (or is above the screen). */
  closingReached: boolean;
  /** A call to action of the page's own is on screen ([data-hides-sticky]). */
  ownActionVisible: boolean;
}
export const stickyVisible = (f: StickyFacts): boolean => !f.heroVisible && !f.closingReached && !f.ownActionVisible;
