import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

const { default: i18n } = await import("@/i18n");
const { getErrorMessage } = await import("./errors");

const apiError = (data: Record<string, unknown>) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 400,
    statusText: "Bad Request",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

describe("getErrorMessage", () => {
  it("translates a known error code in both languages", async () => {
    const err = apiError({ code: "EMPTY_ALLOW_LIST", error: "EMPTY_ALLOW_LIST: a restricted list needs at least one payment method" });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(err)).toBe("Pick at least one payment method, or allow all.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(err)).toBe("اختر طريقة دفع واحدة على الأقل، أو اسمح بكل الطرق.");
    await i18n.changeLanguage("en");
  });

  it("words the payroll refusals in the reader's language, with the amount (E2E payroll AV-5)", async () => {
    await i18n.changeLanguage("ar");
    const cap = apiError({ code: "ADVANCE_OVER_CAP", error: "That's over the advance cap — at most 3250 EGP more; the owner can approve it.", vars: { more_egp: 3250, more_piastres: 325000 } });
    expect(getErrorMessage(cap)).toMatch(/3250/);
    expect(getErrorMessage(cap)).not.toMatch(/[A-Za-z]{3,}/);
    for (const code of ["ABOVE_LIMIT", "OWN_ADVANCE", "OWN_PAY_LINE"]) {
      expect(getErrorMessage(apiError({ code, error: "English" }))).not.toBe("English");
    }
    await i18n.changeLanguage("en");
    expect(getErrorMessage(cap)).toMatch(/3250 EGP/);
  });

  it("words an over-receive by its code, whether the server answers 400 or 409 (W9, B6)", async () => {
    const body = { code: "OVER_RECEIVE_NEEDS_NOTE", error: "Conflict: More arrived than was sent; add a note" };
    const conflict = apiError(body);
    conflict.response!.status = 409;
    for (const err of [apiError(body), conflict]) {
      await i18n.changeLanguage("en");
      expect(getErrorMessage(err)).toBe("More arrived than was sent. Add a note saying why.");
      await i18n.changeLanguage("ar");
      expect(getErrorMessage(err)).toBe("وصلت كمية أكبر مما أُرسل. أضف ملاحظة توضح السبب.");
    }
    await i18n.changeLanguage("en");
  });

  it("words the customer sweep's new refusals by their code in both languages (fee, tables, bookings, push)", async () => {
    // The server's English `error` must never be what an Arabic reader sees.
    const codes = [
      "DELIVERY_FEE_CHANGED", "TABLE_HAS_SEATED_PARTY", "TABLE_HAS_OPEN_TICKET", "DELIVERY_PAST_PREPARING",
      "BOOKING_SEATED_TABLE_TAKEN", "BOOKING_SEATED_TOO_SMALL", "BOOKING_NOT_CHANGEABLE", "PUSH_TOKEN_MOVED",
    ];
    for (const code of codes) {
      const err = apiError({ code, error: "Conflict: server words", vars: code === "DELIVERY_FEE_CHANGED" ? { fee: 2500, quoted_fee: 2000 } : undefined });
      err.response!.status = 409;
      await i18n.changeLanguage("en");
      expect(getErrorMessage(err), code).toBe(i18n.t(`errors.codes.${code}`));
      expect(getErrorMessage(err), code).not.toBe("server words");
      await i18n.changeLanguage("ar");
      expect(getErrorMessage(err), code).toMatch(/[\u0600-\u06FF]/);
      expect(getErrorMessage(err), code).not.toMatch(/[A-Za-z]{3,}/);
    }
    await i18n.changeLanguage("en");
  });

  it("words a short password and an email already in use in the reader's language (account changes)", async () => {
    // Staff edit leaked the database's own words for a taken email; both now come coded.
    const short = apiError({ code: "PASSWORD_TOO_SHORT", error: "Bad request: A password must be at least 8 characters" });
    const taken = apiError({ code: "EMAIL_IN_USE", error: "Conflict: Email already in use" });
    taken.response!.status = 409;
    await i18n.changeLanguage("en");
    expect(getErrorMessage(short)).toBe("Password must be at least 8 characters.");
    expect(getErrorMessage(taken)).toBe("This email is already used by another account.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(short)).toBe("يجب ألا تقل كلمة المرور عن 8 أحرف.");
    expect(getErrorMessage(taken)).toBe("هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر.");
    await i18n.changeLanguage("en");
  });

  it("says a session ended because a manager removed or turned off the account (P1)", async () => {
    // A coded 401: the server says WHY the session ended, not just "sign in again".
    const removed = apiError({ code: "ACCOUNT_REMOVED", error: "This account was removed by a manager." });
    const inactive = apiError({ code: "ACCOUNT_INACTIVE", error: "This account was turned off by a manager." });
    removed.response!.status = 401;
    inactive.response!.status = 401;
    await i18n.changeLanguage("en");
    expect(getErrorMessage(removed)).toBe("Your account was removed by a manager. Ask the owner or a manager if this is a mistake.");
    expect(getErrorMessage(inactive)).toBe("Your account was turned off by a manager. Ask them to turn it back on.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(removed)).toMatch(/حذف أحد المديرين حسابك/);
    expect(getErrorMessage(inactive)).toMatch(/أوقف أحد المديرين حسابك/);
    await i18n.changeLanguage("en");
  });

  it("words a till name already taken and a blank name (P1 review)", async () => {
    const taken = apiError({ code: "NAME_TAKEN", error: "A teller, waiter or kitchen user with this name already exists" });
    taken.response!.status = 409;
    const blank = apiError({ code: "NAME_REQUIRED", error: "A name is required" });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(taken)).toBe("Someone who signs in at the till already goes by this name. Choose a different name.");
    expect(getErrorMessage(blank)).toBe("Enter a name.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(taken)).toBe("هناك شخص يسجّل الدخول على نقطة البيع بهذا الاسم بالفعل. اختر اسمًا آخر.");
    expect(getErrorMessage(blank)).toBe("أدخل اسمًا.");
    await i18n.changeLanguage("en");
  });

  it("falls back to the server message for unknown codes", () => {
    expect(getErrorMessage(apiError({ code: "SOMETHING_NEW", error: "Server says no" }))).toBe("Server says no");
  });

  it("words a closed month by whether it is paid (PERIOD_CLOSED vars.paid)", async () => {
    await i18n.changeLanguage("en");
    const approved = apiError({ code: "PERIOD_CLOSED", error: "x", vars: { date: "2026-09-24", paid: false } });
    const paid = apiError({ code: "PERIOD_CLOSED", error: "x", vars: { date: "2026-09-24", paid: true } });
    expect(getErrorMessage(approved)).toMatch(/Reopen it first/);
    expect(getErrorMessage(paid)).not.toMatch(/[Rr]eopen/);
    expect(getErrorMessage(paid)).toMatch(/paid.*open month/);
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(paid)).not.toMatch(/افتح/);
    expect(getErrorMessage(paid)).toMatch(/مصروف/);
    await i18n.changeLanguage("en");
  });

  it("words deciding your own flag (OWN_DECISION) in the user's language", async () => {
    // E2E clocking: Karim ignoring his own flag on the Arabic dashboard saw the
    // server's English "Someone else has to decide this one."
    const err = apiError({ code: "OWN_DECISION", error: "Someone else has to decide this one." });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(err)).toMatch(/about you/);
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(err)).not.toBe("Someone else has to decide this one.");
    expect(getErrorMessage(err)).toMatch(/يخصّك/);
    await i18n.changeLanguage("en");
  });

  it("fills a refusal's figures into its words (OUTSIDE_FENCE, SHIFT_ENDED)", async () => {
    await i18n.changeLanguage("en");
    expect(getErrorMessage(apiError({ code: "OUTSIDE_FENCE", error: "x", vars: { distance_m: 1470, radius_m: 200 } }))).toBe(
      "The phone is 1470 m from the branch; clocking in needs it within 200 m.",
    );
    expect(getErrorMessage(apiError({ code: "SHIFT_ENDED", error: "x", vars: { shift: "Evening" } }))).toBe("Evening has already ended.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(apiError({ code: "SHIFT_ENDED", error: "x", vars: { shift: "Evening" } }))).toBe("انتهت وردية Evening بالفعل.");
    await i18n.changeLanguage("en");
  });

  it("words AMOUNT_OUT_OF_RANGE in English and Arabic", async () => {
    const err = apiError({ code: "AMOUNT_OUT_OF_RANGE", error: "x", vars: { field: "unit_price", value: 200_000_000, max: 100_000_000 } });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(err)).toBe(
      "That amount is over the limit. A price can be at most 1,000,000 EGP, a line at most 10,000 units, and an add-on at most 99 per item.",
    );
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(err)).toBe("هذا المبلغ أكبر من الحد المسموح. السعر حتى 1,000,000 جنيه، والسطر حتى 10,000 وحدة، والإضافة حتى 99 لكل صنف.");
    await i18n.changeLanguage("en");
  });

  it("names who is already on the block when a move would drop it (ALREADY_ROSTERED with vars, B-ROTA-1)", async () => {
    const named = apiError({ code: "ALREADY_ROSTERED", error: "x", vars: { name: "Karim Mostafa", shift: "Morning", date: "2026-10-03" } });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(named)).toMatch(/^Karim Mostafa is already on Morning on .+\. Nothing was moved\.$/);
    // The app's claim path sends no figures: the plain wording stays.
    expect(getErrorMessage(apiError({ code: "ALREADY_ROSTERED", error: "x" }))).toBe("They're already on that shift.");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(named)).toMatch(/^Karim Mostafa مُجدول بالفعل في وردية Morning يوم .+\. لم يُنقل شيء\.$/);
    await i18n.changeLanguage("en");
  });
});


describe("getErrorMessage: no English sentence on an Arabic screen", () => {
  const withStatus = (status: number, data: Record<string, unknown>) =>
    new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
      status,
      statusText: "",
      headers: {},
      config: { headers: new AxiosHeaders() },
      data,
    });

  it("keeps the server's sentence in English, words its status in Arabic", async () => {
    const conflict = withStatus(409, { error: "Conflict: Slug 'x' is already taken" });
    await i18n.changeLanguage("en");
    expect(getErrorMessage(conflict)).toBe("Slug 'x' is already taken");
    await i18n.changeLanguage("ar");
    expect(getErrorMessage(conflict)).toBe(i18n.t("errors.conflict"));
    // A 400 without a code reads as a validation problem, not axios's English.
    expect(getErrorMessage(withStatus(400, { error: "Bad Request: name is empty" }))).toBe(i18n.t("errors.validation"));
    // An Arabic sentence from the server is kept as it is.
    expect(getErrorMessage(withStatus(409, { error: "الاسم مستخدم" }))).toBe("الاسم مستخدم");
    await i18n.changeLanguage("en");
  });
});
