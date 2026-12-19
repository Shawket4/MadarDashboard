import type { SupplierDocFull } from "@/data/api/generated/models";
import { BillDialog } from "./bill-dialog";

/** A debit note: the bill form with an "against bill" choice. Started from a bill, it is pre-set to it. */
export function DebitNoteDialog({
  open, onOpenChange, against, doc, onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  against?: { id: string; supplier_id: string } | null;
  doc?: SupplierDocFull | null;
  onSaved?: (doc: SupplierDocFull) => void;
}) {
  return <BillDialog open={open} onOpenChange={onOpenChange} kind="debit_note" appliesTo={against} doc={doc} onSaved={onSaved} />;
}
