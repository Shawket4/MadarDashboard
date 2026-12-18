/**
 * Every refusal code the server can send has words in both languages (sweep SEC-F9).
 *
 * The codes come from `server-error-codes.json`, which `npm run sync:error-codes`
 * reads out of MadarRust and madar-shared. A code with no `errors.codes.<CODE>`
 * in en.json AND ar.json fails here, unless `error-codes-not-worded.json` gives
 * the reason no screen can receive it. madar's Flutter dashboard checks the same
 * two files, synced with these strings by its `tool/sync_dashboard_i18n.py`. So
 * a track that adds a code to the server and re-syncs the list cannot ship it
 * unworded: the Arabic dashboard would show the server's English sentence, or a
 * bare status ("Something went wrong").
 */
import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import en from "@/i18n/locales/en.json";
import ar from "@/i18n/locales/ar.json";
import notWorded from "./error-codes-not-worded.json";
import server from "./server-error-codes.json";

const { default: i18n } = await import("@/i18n");
const { getErrorMessage } = await import("./errors");

/** Codes no screen in either dashboard receives, each with why. Every other code needs words. */
const NOT_WORDED_HERE = notWorded.codes as Record<string, string>;

const codes = server.codes as string[];
const enCodes = (en as { errors: { codes: Record<string, string> } }).errors
  .codes;
const arCodes = (ar as { errors: { codes: Record<string, string> } }).errors
  .codes;

const refusal = (code: string, status = 409) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "Conflict",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { code, error: "Conflict: The server's English sentence" },
  });

describe("server refusal codes have words (SEC-F9)", () => {
  it("the list was read from a server checkout", () => {
    expect(codes.length).toBeGreaterThan(200);
    expect(codes).toContain("ORG_SUSPENDED");
    expect([...codes].sort()).toEqual(codes);
  });

  it("every code the server can send is worded in English and Arabic, or says why not", () => {
    const missing = codes.filter(
      (c) =>
        !(c in NOT_WORDED_HERE) && !(enCodes[c]?.trim() && arCodes[c]?.trim()),
    );
    expect(missing).toEqual([]);
  });

  it("an exclusion names a code the server still sends, and is not also worded", () => {
    expect(
      Object.keys(NOT_WORDED_HERE).filter((c) => !codes.includes(c)),
    ).toEqual([]);
    expect(Object.keys(NOT_WORDED_HERE).filter((c) => c in enCodes)).toEqual(
      [],
    );
  });

  it("the nine refusal codes from the security fixes read in the reader's language", async () => {
    const nine = [
      "LAST_BRANCH",
      "BRANCHES_REQUIRED",
      "OUTSIDE_YOUR_BRANCHES",
      "OTP_LIMIT",
      "OTP_LOCKED",
      "BOOKING_OVERLAP",
      "BOOKING_LIMIT",
      "DEVICE_OTHER_BRANCH",
      "LOYALTY_SALE_REFUNDED",
    ];
    for (const code of nine) {
      await i18n.changeLanguage("en");
      expect(getErrorMessage(refusal(code)), code).toBe(enCodes[code]);
      await i18n.changeLanguage("ar");
      const said = getErrorMessage(refusal(code));
      expect(said, code).toBe(arCodes[code]);
      expect(said, code).not.toMatch(/[A-Za-z]{3,}/);
    }
    await i18n.changeLanguage("en");
  });
});
