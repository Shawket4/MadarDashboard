import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  label: string;
  confirmLabel: string;
  /** A note is required (Send back, Close short) or optional (Cancel). */
  required?: boolean;
  destructive?: boolean;
  /** Does the step; the dialog stays open and busy until it settles, and closes on success. */
  onConfirm: (note: string) => Promise<void>;
}

/** One note, then one step: the body of "Send back", "Close short" and "Cancel order". */
export function PoNoteDialog({ open, onOpenChange, title, description, label, confirmLabel, required, destructive, onConfirm }: Props) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setNote("");
  }, [open]);

  const submit = async () => {
    if (required && !note.trim()) return;
    setBusy(true);
    try {
      await onConfirm(note.trim());
      onOpenChange(false);
    } catch {
      /* the caller toasted the refusal; the dialog stays so the note is not lost */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="po-note">{label}</Label>
          <Textarea id="po-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            loading={busy}
            disabled={required ? !note.trim() : false}
            onClick={() => void submit()}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
