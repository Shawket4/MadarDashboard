import type { DueSchedule } from "@/data/api/generated/models";
import type { OpenLine } from "./lib";

/** Every open installment of the schedule, flat: what a payment can be set against. */
export const openLinesOf = (due: DueSchedule | undefined): OpenLine[] =>
  (due?.groups ?? []).flatMap((g) =>
    g.lines.filter((l) => l.residual > 0).map((l) => ({
      installment_id: l.installment_id, doc_id: l.doc_id, ref: l.ref, due_date: l.due_date, residual: l.residual,
    })),
  );
