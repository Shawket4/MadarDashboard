/** Create or edit a payment term: instalments (percent or fixed), when each falls due; the last takes the rest. */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";

import { MoneyField } from "@/components/inputs/money-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { createPaymentTerm, updatePaymentTerm } from "@/data/api/generated/api";
import type { DueMode, PaymentTerm, TermLineKind } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { bpToPercentText, invalidatePayables, percentTextToBp } from "./lib";

interface L { key: number; kind: TermLineKind; percent: string; amount: number | null; mode: DueMode; days: string; dom: string }
const MODES: DueMode[] = ["days_after", "end_of_month_plus", "day_of_next_month"];
const MODE_FB: Record<DueMode, string> = { days_after: "Days after the bill date", end_of_month_plus: "End of month plus days", day_of_next_month: "A day of next month" };

/** The wire lines of the form. The last one takes the rest: a percent line holding what the others leave. */
export function termLines(lines: L[]) {
  const percentSum = lines.slice(0, -1).reduce((s, l) => s + (l.kind === "percent" ? (percentTextToBp(l.percent) ?? 0) : 0), 0);
  return lines.map((l, i) => {
    const last = i === lines.length - 1;
    const base = {
      due_mode: l.mode,
      days: l.mode === "day_of_next_month" ? 0 : Number(l.days) || 0,
      day_of_month: l.mode === "day_of_next_month" ? Number(l.dom) || 1 : null,
    };
    if (last) return { kind: "percent" as const, percent_bp: Math.max(0, 10000 - percentSum), ...base };
    return l.kind === "percent"
      ? { kind: "percent" as const, percent_bp: percentTextToBp(l.percent), ...base }
      : { kind: "fixed" as const, amount: l.amount, ...base };
  });
}

export function TermDialog({ open, onOpenChange, term }: { open: boolean; onOpenChange: (o: boolean) => void; term?: PaymentTerm | null }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const keys = useDialogAttemptKeys(open);
  const seq = useRef(0);
  const blank = (): L => ({ key: ++seq.current, kind: "percent", percent: "100", amount: null, mode: "days_after", days: "30", dom: "10" });
  const [name, setName] = useState("");
  const [active, setActive] = useState(true);
  const [lines, setLines] = useState<L[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(term?.name ?? "");
    setActive(term?.is_active ?? true);
    setLines(term ? term.lines.map((l) => ({ key: ++seq.current, kind: l.kind, percent: l.percent_bp != null ? bpToPercentText(l.percent_bp) : "", amount: l.amount ?? null, mode: l.due_mode, days: String(l.days), dom: String(l.day_of_month ?? 10) })) : [blank()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (key: number, patch: Partial<L>) => setLines((p) => p.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const valid = name.trim() !== "" && lines.length > 0 && lines.slice(0, -1).every((l) => (l.kind === "percent" ? percentTextToBp(l.percent) !== null : (l.amount ?? 0) > 0));

  const save = async () => {
    setBusy(true);
    try {
      const body = { name: name.trim(), is_active: active, lines: termLines(lines) };
      if (term) await updatePaymentTerm(term.id, body as never);
      else {
        await createPaymentTerm(orgId, body as never);
        keys.settle(body);
      }
      await invalidatePayables();
      toast.success(t("payables.toast.saved", "Saved."));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{term ? term.name : t("payables.action.newTerm", "New payment term")}</DialogTitle>
          <DialogDescription>{t("payables.terms.lastTakesRest", "The last line always takes whatever is left, so the parts add up exactly to the bill.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5"><Label htmlFor="term-name">{t("payables.terms.name", "Name")}</Label><Input id="term-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <label className="flex items-center gap-2 pb-2 text-sm"><Switch checked={active} onCheckedChange={setActive} aria-label={t("payables.terms.active", "Active")} />{t("payables.terms.active", "Active")}</label>
          </div>
          {lines.map((l, i) => {
            const last = i === lines.length - 1;
            return (
              <div key={l.key} className="grid grid-cols-2 items-end gap-2 rounded-lg border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)_minmax(0,5rem)_auto]" data-testid="term-line">
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">{t("payables.terms.kind.percent", "Percent")}</Label>
                  {last ? (
                    <p className="flex h-9 items-center text-sm text-muted-foreground">{t("payables.terms.rest", "The rest")}</p>
                  ) : (
                    <Select value={l.kind} onValueChange={(v) => set(l.key, { kind: v as TermLineKind })}>
                      <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">{t("payables.terms.kind.percent", "Percent")}</SelectItem>
                        <SelectItem value="fixed">{t("payables.terms.kind.fixed", "Fixed amount")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">{l.kind === "percent" ? "%" : t("payables.field.amount", "Amount")}</Label>
                  {last ? <div className="h-9" /> : l.kind === "percent" ? <Input inputMode="decimal" value={l.percent} onChange={(e) => set(l.key, { percent: e.target.value })} aria-label="%" /> : <MoneyField value={l.amount} onChange={(v) => set(l.key, { amount: v })} allowEmpty />}
                </div>
                <div className="col-span-2 min-w-0 space-y-1 sm:col-span-1">
                  <Label className="text-xs">{t("payables.terms.dueMode", "When due")}</Label>
                  <Select value={l.mode} onValueChange={(v) => set(l.key, { mode: v as DueMode })}>
                    {/* Its own flexible column (min-w-0): the long mode names stay inside it, never under the Days field. */}
                    <SelectTrigger className="w-full min-w-0" aria-label={t("payables.terms.dueMode", "When due")}><SelectValue /></SelectTrigger>
                    <SelectContent>{MODES.map((m) => <SelectItem key={m} value={m}>{t(`payables.terms.mode.${m}`, MODE_FB[m])}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">{l.mode === "day_of_next_month" ? t("payables.terms.dayOfMonth", "Day of month") : t("payables.terms.days", "Days")}</Label>
                  <Input type="number" min="0" max={l.mode === "day_of_next_month" ? 28 : 365} value={l.mode === "day_of_next_month" ? l.dom : l.days} onChange={(e) => set(l.key, l.mode === "day_of_next_month" ? { dom: e.target.value } : { days: e.target.value })} />
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={t("payables.action.removeLine", "Remove line")} disabled={lines.length === 1} onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))}><X className="size-4" /></Button>
              </div>
            );
          })}
          <Button variant="outline" size="sm" onClick={() => setLines((p) => [...p, blank()])}><Plus className="size-4" /> {t("payables.action.addLine", "Add line")}</Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void save()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
