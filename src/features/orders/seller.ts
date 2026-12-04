import type { ColumnDef } from "@tanstack/react-table";
import type { TFunction } from "i18next";

import type { Order, ServeShare, ServedBy } from "@/data/api/generated/models";
import i18n from "@/i18n";

/** How a list of names is joined, in the language on screen. */
const listSeparator = (): string => ((i18n.resolvedLanguage ?? i18n.language ?? "en").startsWith("ar") ? "، " : ", ");

/**
 * The people a sale is shared between, when it was split across the people who
 * served it (`serve_shares`): each with their own part of every figure. The API
 * lists them largest share first, the lead person (`sold_by`) at the head; this
 * keeps that order and decides nothing. Empty for every sale one person served.
 */
export const servers = (o: Pick<Order, "serve_shares">): ServeShare[] => {
  const shares = o.serve_shares ?? [];
  return shares.length > 1 ? shares : [];
};

/**
 * Who sold an order, the "Teller" every order surface shows: the person picked
 * at checkout on a branch that asks (`sold_by`), else whoever was signed in on
 * the till (`teller_id`). With nobody picked it reads exactly as before. A sale
 * split across several people names them all, largest share first
 * ("Mona, Karim"), as its receipt does.
 */
export const sellerName = (o: Pick<Order, "teller_name" | "sold_by_name" | "serve_shares">): string => {
  const names = servers(o)
    .map((p) => p.name)
    .filter((n): n is string => !!n);
  return names.length > 1 ? names.join(listSeparator()) : (o.sold_by_name ?? o.teller_name);
};

/**
 * The signed-in person, named apart only when someone else was picked as
 * serving. `teller_id` stays the person accountable for the drawer and the
 * money permissions, so it is worth showing when it differs; null otherwise,
 * and null when they are one of the people a split sale is shared between
 * (they are already named).
 */
export const signedInOther = (o: Pick<Order, "teller_id" | "teller_name" | "sold_by" | "serve_shares">): string | null =>
  o.sold_by && o.sold_by !== o.teller_id && !servers(o).some((p) => p.person === o.teller_id) ? o.teller_name : null;

/**
 * Who served a line's units, as words: "Mona" when one person served all of
 * it, "Mona 2 · Karim 1" when the line was divided. Null on a line of a sale
 * that was not split.
 */
export const servedByText = (served: ServedBy[] | null | undefined): string | null => {
  const people = (served ?? []).filter((p) => p.units > 0);
  if (people.length === 0) return null;
  const name = (p: ServedBy) => p.name ?? "—";
  return people.length === 1 ? name(people[0]) : people.map((p) => `${name(p)} ${p.units}`).join(" · ");
};

/** The people of a split sale who took part of its tip, with what each took. */
export const tipShares = (o: Pick<Order, "serve_shares">): { person: string; name: string; tip: number }[] =>
  servers(o)
    .filter((p) => p.tip > 0)
    .map((p) => ({ person: p.person, name: p.name ?? "—", tip: p.tip }));

/** The orders list's Teller column: who sold (same id as before, `teller_name`). */
export const tellerColumn = (t: TFunction): ColumnDef<Order> => ({
  id: "teller_name",
  accessorFn: sellerName,
  header: t("tills.teller", "Teller"),
  meta: { label: t("tills.teller", "Teller") },
});
