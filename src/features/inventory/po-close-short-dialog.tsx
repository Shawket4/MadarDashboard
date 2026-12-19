import { useTranslation } from "react-i18next";

import { PoNoteDialog } from "./po-note-dialog";

/** Close a partly received order without the rest; the reason (required) stays on the order. */
export function PoCloseShortDialog({ open, onOpenChange, reference, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reference: string;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <PoNoteDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("inventory.purchasing.closeShortTitle", "Close {{ref}} without the rest?", { ref: reference })}
      description={t("inventory.purchasing.closeShortHint", "The missing quantity stays recorded as not received.")}
      label={t("inventory.purchasing.reason", "Reason")}
      confirmLabel={t("inventory.purchasing.closeShort", "Close short")}
      required
      onConfirm={onConfirm}
    />
  );
}
