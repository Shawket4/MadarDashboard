import { afterEach, describe, expect, it } from "vitest";

import i18n from "@/i18n";
import type { Order, PaymentLeg } from "@/data/api/generated/models";
import { fmtMoney } from "./format";

// Money widening W4: a figure above 2^31 (30,000,000.00 EGP = 3_000_000_000 piastres)
// must survive the client's JSON decode, a re-encode, and the money formatter.
// The API client (axios) parses responses with JSON.parse; no money-bearing response
// is validated by a runtime zod schema, so that is the decode path under test.
// A JS number is a double either way, so this holds before and after the int32 -> int64 spec change.
const BIG = 3_000_000_000;
const JUST_OVER_I32 = 2_147_483_648;

const body = `{"id":"o1","total_amount":${BIG},"payment_legs":[{"method":"card","amount":${JUST_OVER_I32}},{"method":"cash","amount":${BIG - JUST_OVER_I32},"is_cash":true}]}`;

describe("money above 2^31 (wire to screen)", () => {
  afterEach(() => i18n.changeLanguage("en"));

  it("decodes exactly and re-encodes unchanged", () => {
    const o = JSON.parse(body) as Pick<Order, "total_amount"> & { payment_legs: PaymentLeg[] };
    expect(o.total_amount).toBe(3000000000);
    expect(o.payment_legs[0].amount).toBe(2147483648);
    expect(o.payment_legs[1].amount).toBe(852516352);
    expect(o.payment_legs.reduce((s, l) => s + l.amount, 0)).toBe(o.total_amount);

    const again = JSON.parse(JSON.stringify(o)) as typeof o;
    expect(again).toEqual(o);
    expect(JSON.stringify(o)).toContain('"total_amount":3000000000');
    expect(JSON.stringify(o)).toContain('"amount":2147483648');
  });

  it("English: shows the exact EGP figure", async () => {
    await i18n.changeLanguage("en");
    expect(fmtMoney(BIG)).toBe("EGP 30,000,000.00");
    expect(fmtMoney(JUST_OVER_I32)).toBe("EGP 21,474,836.48");
    expect(fmtMoney(-BIG)).toBe("−EGP 30,000,000.00");
  });

  it("Arabic: shows the exact figure, LTR-isolated, label after", async () => {
    await i18n.changeLanguage("ar");
    expect(fmtMoney(BIG)).toBe("⁦30,000,000.00⁩ ج.م");
    expect(fmtMoney(JUST_OVER_I32)).toBe("⁦21,474,836.48⁩ ج.م");
  });
});
