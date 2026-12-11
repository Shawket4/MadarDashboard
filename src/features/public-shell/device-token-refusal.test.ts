// @vitest-environment node
/**
 * Every public write that SENDS a stored device token also forgets it when the
 * server refuses it.
 *
 * The token (`guest.ts`) lets a phone skip the WhatsApp code for 90 days. When
 * the server stops honouring it (the 90 days ran out, or the secret behind it
 * changed), a page that keeps it sends it again on every tap and is refused
 * again, for ever: the customer can never book or order from that phone (sweep
 * WEB-4: the booking and order pages did exactly that; the loyalty pages did not).
 *
 * This walks src/features for a `device_token:` property and asks that the file
 * (or the page that sends what it builds) calls `clearDeviceToken`. Each page has
 * its own behavioural test (reserve-page.test.tsx, checkout-retry.test.tsx,
 * join-page and tapped-page tests).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../..");
const FEATURES = join(ROOT, "src/features");

/** A builder whose request another file sends: that file handles the refusal. */
const SENT_BY: Record<string, string> = {
  "src/features/loyalty/public/join-form.ts": "src/features/loyalty/public/join-page.tsx",
};
/** Reads, not writes: a refused token there shows nothing, it does not loop. */
const READS: Record<string, string> = {
  "src/features/public-ordering/order-now/order-now-page.tsx": "the card's context query (GET): a token that does not unlock it moves on to the next, then to a code",
};

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

describe("a refused device token is forgotten", () => {
  const files = walk(FEATURES)
    .map((p) => ({ file: relative(ROOT, p), src: readFileSync(p, "utf8") }))
    .filter((f) => /\bdevice_token\s*:/.test(f.src));

  it("every file that sends one calls clearDeviceToken (or the page that sends it does)", () => {
    const missing = files
      .filter((f) => !READS[f.file])
      .filter((f) => {
        const handler = SENT_BY[f.file] ?? f.file;
        return !/\bclearDeviceToken\(/.test(readFileSync(join(ROOT, handler), "utf8"));
      })
      .map((f) => f.file);
    expect(missing).toEqual([]);
  });

  it("the lists name files that still exist and still send one", () => {
    const sending = new Set(files.map((f) => f.file));
    for (const f of [...Object.keys(SENT_BY), ...Object.keys(READS)]) expect(sending).toContain(f);
  });
});
