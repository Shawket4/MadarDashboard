import type { PlSection, ProfitLoss } from "@/data/api/generated/models";

type TotalKey = "gross_profit" | "operating_profit" | "net_profit";

/**
 * The order a profit and loss reads in. Section totals and the four running
 * figures all come from the server; the page only lays them out.
 */
export const PL_ORDER: ({ kind: "section"; key: PlSection["key"] } | { kind: "total"; key: TotalKey })[] = [
  { kind: "section", key: "revenue" },
  { kind: "section", key: "cost_of_sales" },
  { kind: "total", key: "gross_profit" },
  { kind: "section", key: "operating_expenses" },
  { kind: "total", key: "operating_profit" },
  { kind: "section", key: "other_income" },
  { kind: "section", key: "other_expenses" },
  { kind: "total", key: "net_profit" },
];

/** A running figure's own comparison, where the report carries one. */
export const compareOf = (pl: ProfitLoss, key: TotalKey): number | null | undefined =>
  pl[`compare_${key}` as "compare_net_profit"];
