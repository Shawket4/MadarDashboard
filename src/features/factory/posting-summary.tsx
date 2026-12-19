import { useTranslation } from "react-i18next";

import type { ProductionOrder } from "@/data/api/generated/models";
import { fmtDateTime, fmtMoney, fmtNumber } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { postingSummary, unitLabel } from "./lib";

const signedQty = (n: number) => `${n > 0 ? "+" : ""}${fmtNumber(n)}`;

/**
 * What posting a done order did to the stock: one row per input ("Used by
 * PR-n") and the output ("Made by PR-n"), then what left, what came in, and
 * the extra cost between them.
 */
export function PostingSummary({ order }: { order: ProductionOrder }) {
  const { t } = useTranslation();
  const s = postingSummary(order);
  // An LTR isolate keeps PR-14 whole inside an Arabic sentence.
  const ref = ltrIsolate(order.reference);
  return (
    <section className="space-y-3">
      {order.completed ? (
        <p className="text-sm text-muted-foreground">
          {t("factory.stock.posted", {
            location: order.branch_name,
            time: fmtDateTime(order.completed.at),
            name: order.completed.by_name,
            defaultValue: `${order.branch_name} · posted ${fmtDateTime(order.completed.at)} by ${order.completed.by_name}`,
          })}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="p-2 text-start font-medium">{t("factory.stock.itemAt", "Item at the factory")}</th>
              <th className="p-2 text-start font-medium" />
              <th className="p-2 text-end font-medium">{t("factory.stock.change", "Change")}</th>
              <th className="p-2 text-end font-medium">{t("factory.stock.value", "Value")}</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={`${r.kind}-${r.name}`} className="border-t">
                <td className="p-2">{r.name}</td>
                <td className="p-2 text-muted-foreground">
                  {r.kind === "used"
                    ? t("factory.stock.usedBy", { ref, defaultValue: `Used by ${ref}` })
                    : t("factory.stock.madeByLine", { ref, defaultValue: `Made by ${ref}` })}
                </td>
                <td className="tabular p-2 text-end">{signedQty(r.qty)} {unitLabel(t, r.unit)}</td>
                <td className="tabular p-2 text-end">{r.value == null ? "—" : fmtMoney(r.value, { signed: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.stock.ingredientsLeft", "Ingredients left the stock")}</dt><dd className="tabular">{fmtMoney(s.ingredientsLeft, { signed: true })}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.stock.outputCameIn", "Output came in")}</dt><dd className="tabular">{fmtMoney(s.outputIn, { signed: true })}</dd></div>
      </dl>
      {s.extraCost != null && s.extraCost > 0 ? (
        <p className="text-xs text-muted-foreground">{t("factory.stock.extraDiff", { amount: fmtMoney(s.extraCost), defaultValue: `The ${fmtMoney(s.extraCost)} between them is the extra cost per batch (gas and labour).` })}</p>
      ) : null}
      {order.cost_missing ? <p className="rounded-lg bg-muted p-3 text-sm">{t("factory.order.costMissing", "An ingredient has no cost yet, so this output carries no cost.")}</p> : null}
    </section>
  );
}
