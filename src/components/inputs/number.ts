import { latinDigits } from "./time";

/**
 * A number as typed (Latin or Arabic-Indic digits) in plain `-123.45` form, or
 * `null` when it is not one. `٬` is always thousands and `٫` always the decimal
 * point. A `,` (review N1, the same rule as the Flutter dashboard's
 * `dashNumberText`):
 * - with a `.`: thousands, which must be well formed (`1,250.00`);
 * - alone and only possibly a decimal point (`0,5`, `0,004`, `12,5`, `1,2345`):
 *   the decimal point;
 * - well-formed thousands (`1,250,000`), or a lone comma before exactly three
 *   digits after 1-999 (`1,250`): thousands, unless `refuseAmbiguousComma` (a
 *   cost per unit, where `1,250` may be 1.25): then that lone `1,250` is not a number;
 * - anything else: not a number.
 */
export function numberText(raw: string, { refuseAmbiguousComma = false }: { refuseAmbiguousComma?: boolean } = {}): string | null {
  let s = latinDigits(raw)
    .trim()
    .replace(/\s/g, "")
    .replace(/[٬٬]/g, ",")
    .replace(/[٫٫]/g, ".")
    .replace(/^−/, "-");
  const sign = s.startsWith("-") ? "-" : "";
  if (sign) s = s.slice(1);
  const grouped = /^[1-9]\d{0,2}(,\d{3})+$/;
  if (s.includes(",")) {
    const dot = s.indexOf(".");
    if (dot >= 0) {
      const whole = s.slice(0, dot);
      if (!grouped.test(whole)) return null;
      s = whole.replace(/,/g, "") + s.slice(dot);
    } else {
      const parts = s.split(",");
      const lone = parts.length === 2;
      const thousands = grouped.test(s);
      if (thousands && !(lone && refuseAmbiguousComma)) s = s.replace(/,/g, "");
      else if (lone && !thousands && parts[1] !== "") s = `${parts[0]}.${parts[1]}`;
      else return null;
    }
  }
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return sign + s;
}

/**
 * Read a number the way it gets typed in Egypt: Latin or Arabic-Indic digits,
 * `٬` as thousands, `.` or `٫` as the decimal point, and a `,` by
 * `numberText`'s rule. `null` when it isn't a number; empty is `null` too.
 */
export function parseNumber(raw: string): number | null {
  const s = numberText(raw);
  if (s === null) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Round to the step's decimals, so 0.1 + 0.2 reads 0.3. */
export const roundTo = (n: number, decimals: number): number => {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
};

export const decimalsOf = (step: number): number => {
  const s = String(step);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
};

/** A number for reading: grouped, Western digits, at most `max` decimals. */
export const fmtFigure = (n: number, min = 0, max = 2): string =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
    numberingSystem: "latn",
  }).format(n);

