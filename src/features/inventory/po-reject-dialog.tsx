import { useTranslation } from "react-i18next";

import { PoNoteDialog } from "./po-note-dialog";

/** Send an order waiting for approval back to its author, with a note (required). */
export function PoRejectDialog({ open, onOpenChange, reference, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reference: string;
  onConfirm: (note: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <PoNoteDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("inventory.purchasing.rejectTitle", "Send {{ref}} back", { ref: reference })}
      label={t("inventory.purchasing.rejectNote", "What should change?")}
      confirmLabel={t("inventory.purchasing.reject", "Send back with a note")}
      required
      onConfirm={onConfirm}
    />
  );
}
