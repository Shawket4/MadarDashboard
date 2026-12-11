import { parseNumber } from "@/components/inputs/number";
import { egpToPiastres } from "@/lib/format";

/**
 * A price pasted from a spreadsheet, in piastres, or null when it is not one.
 * Read like a typed number field reads it (`parseNumber`): grouping commas
 * ("1,250.00", as Excel copies what it displays) and Arabic digits are fine;
 * `parseFloat` read "1,250.00" as 1 (sweep WEB-20).
 */
export function pastedPricePiastres(raw: string | null | undefined): number | null {
  const egp = parseNumber(raw ?? "");
  return egp === null || egp < 0 ? null : egpToPiastres(egp);
}
