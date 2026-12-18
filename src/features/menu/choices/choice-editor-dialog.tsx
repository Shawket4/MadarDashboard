import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useConfirm } from "@/components/app/confirm-dialog";
import { getErrorMessage } from "@/data/api/errors";
import { cn } from "@/lib/utils";
import {
  changedSteps,
  copyOf,
  emptyDoc,
  hasBlocking,
  isDirty,
  newOptionId,
  normalizeDoc,
  problemsByStep,
  stepsOf,
  toggleDrinks,
  type ChoiceDoc,
  type ChoicePreview,
  type Problem,
  type RailStep,
  type StepName,
  type TemplateOffer,
} from "./choice-doc";
import { useLookups } from "./lookups";
import { StepAmount } from "./step-amount";
import { StepKind } from "./step-kind";
import { StepOptions } from "./step-options";
import { StepPrices } from "./step-prices";
import { StepReview } from "./step-review";
import { StepStock } from "./step-stock";
import { StepUsedOn } from "./step-used-on";
import { PreviewPane } from "./preview-pane";
import { choiceRefusal, fetchChoice, useChoiceDoc, useChoiceSummaries, useChoiceTemplates, usePreview, useSaveChoice } from "./use-choices-api";

export interface ChoiceEditorProps {
  orgId: string;
  /** null = a new choice. */
  choiceId: string | null;
  /** Opened from this drink (Studio): templates fit it, step 5 scrolls to it, a new choice starts on it. */
  itemId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (doc: ChoiceDoc) => void;
  /** View without edit rights: every control disabled, no Save. */
  readOnly?: boolean;
}

const PREVIEW_DELAY_MS = 400;

/** The six-step choice editor: rail, step, live preview, one Save. */
export function ChoiceEditorDialog(props: ChoiceEditorProps) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  // The body unmounts with the dialog, so every open starts clean; it reports whether it has unsaved changes.
  const [dirty, setDirty] = useState(false);
  const requestClose = async () => {
    if (dirty && !(await confirm({ title: t("choices.actions.discardTitle"), confirmLabel: t("choices.actions.discard"), cancelLabel: t("choices.actions.keepEditing"), destructive: true }))) return;
    setDirty(false);
    props.onOpenChange(false);
  };
  return (
    <Dialog open={props.open} onOpenChange={(o) => (o ? props.onOpenChange(true) : void requestClose())}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-6xl" data-testid="choice-editor">
        {props.open ? <EditorBody {...props} onDirtyChange={setDirty} requestClose={() => void requestClose()} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditorBody({ orgId, choiceId, itemId, onOpenChange, onSaved, readOnly = false, onDirtyChange, requestClose }: ChoiceEditorProps & { onDirtyChange: (dirty: boolean) => void; requestClose: () => void }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith("ar") ? "ar" : "en";
  const existing = !!choiceId;
  const lookups = useLookups(orgId, true);

  const loaded = useChoiceDoc(choiceId, true);
  const templatesQ = useChoiceTemplates(itemId, !existing);
  const summariesQ = useChoiceSummaries(orgId, itemId, !existing);
  const { save, saving } = useSaveChoice();
  const preview = usePreview();
  // The latest preview call, for the debounced timer below (kept in an effect, never written in render).
  const previewRef = useRef(preview);
  useEffect(() => {
    previewRef.current = preview;
  }, [preview]);

  // A new choice's baseline is its blank start: leaving it untouched asks nothing.
  const [initial] = useState<ChoiceDoc | null>(() => (existing ? null : emptyDoc("list", null)));
  const [doc, setDoc] = useState<ChoiceDoc | null>(initial);
  const [baseline, setBaseline] = useState<ChoiceDoc | null>(initial);
  const [step, setStep] = useState<RailStep>(existing ? "review" : "kind");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [previewData, setPreviewData] = useState<ChoicePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [notice, setNotice] = useState<"invalid" | "changed" | null>(null);
  const loadedRev = useRef<string | null>(null);
  const seeded = useRef(false);

  // An existing choice: take what the server sent (again after Reload).
  useEffect(() => {
    const d = loaded.data;
    if (!existing || !d) return;
    const key = `${d.id}:${d.revision}`;
    if (loadedRev.current === key) return;
    loadedRev.current = key;
    setDoc(structuredClone(d));
    setBaseline(structuredClone(d));
  }, [existing, loaded.data]);

  // A new choice opened from a drink starts on that drink.
  useEffect(() => {
    if (existing || !itemId || seeded.current || lookups.items.length === 0) return;
    const item = lookups.items.find((i) => i.id === itemId);
    if (!item) return;
    seeded.current = true;
    const drink = [{ id: item.id, name: item.name, name_ar: (item.name_translations as { ar?: string } | null)?.ar ?? null, category_id: item.category_id }];
    const seed = (d: ChoiceDoc | null) => (d && d.used_on.length === 0 ? toggleDrinks(d, drink, true) : d);
    setDoc(seed);
    setBaseline(seed);
  }, [existing, itemId, lookups.items]);

  const update = useCallback((change: (d: ChoiceDoc) => ChoiceDoc) => {
    setDoc((d) => (d ? normalizeDoc(change(d)) : d));
  }, []);

  const dirty = !!doc && isDirty(baseline, doc);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  // The live preview: debounced on every change (C8), the server's `check` is the one rule.
  const docKey = useMemo(() => (doc ? JSON.stringify(doc) : ""), [doc]);
  const reqId = useRef(0);
  // A 422 for this very document: its problems stand (a preview of the same document would say the same).
  const refusedKey = useRef<string | null>(null);
  const firstPreview = useRef(true);
  useEffect(() => {
    if (!doc) return;
    const id = ++reqId.current;
    const delay = firstPreview.current ? 0 : PREVIEW_DELAY_MS;
    firstPreview.current = false;
    const handle = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const p = await previewRef.current(doc, lang);
        if (id !== reqId.current) return;
        setPreviewData(p);
        setPreviewFailed(false);
        if (refusedKey.current !== docKey) {
          setProblems(p.problems ?? []);
          setNotice((n) => (n === "invalid" ? null : n));
        }
      } catch {
        if (id === reqId.current) setPreviewFailed(true);
      } finally {
        if (id === reqId.current) setPreviewLoading(false);
      }
    }, delay);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, lang]);

  const steps = useMemo(() => (doc ? stepsOf(doc, lookups.stock) : (["kind"] as RailStep[])), [doc, lookups.stock]);
  const byStep = useMemo(() => problemsByStep(problems), [problems]);
  const changed = useMemo(() => new Set<StepName>(doc && existing ? changedSteps(baseline, doc) : []), [baseline, doc, existing]);
  const current: RailStep = steps.includes(step) ? step : steps[0];
  const at = steps.indexOf(current);
  const blockingHere = current !== "review" && hasBlocking(problems, current);
  const anyBlocking = problems.some((p) => p.blocking);
  const canSave = !readOnly && !!doc && !saving && !anyBlocking && (existing ? dirty : current === "review");

  const ownerItemName = lookups.items.find((i) => i.id === itemId)?.name;

  const applyTemplate = (offer: TemplateOffer) => {
    if (!offer.doc) return;
    const tpl = offer.doc;
    update((d) => ({
      ...tpl,
      options: tpl.options.map((o) => ({ ...o, id: o.id || newOptionId() })),
      name: d.name.trim() ? d.name : tpl.name,
      name_ar: d.name_ar?.trim() ? d.name_ar : tpl.name_ar,
      owner_item_id: d.owner_item_id ?? null,
      used_on: tpl.used_on.length ? tpl.used_on : d.used_on,
    }));
  };
  const applyCopy = async (id: string) => {
    try {
      const src = await fetchChoice(id);
      update((d) => ({ ...copyOf(src), owner_item_id: d.owner_item_id ?? null, used_on: d.used_on }));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const doSave = async () => {
    if (!doc) return;
    try {
      const saved = await save(doc);
      onDirtyChange(false);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (e) {
      const r = choiceRefusal(e);
      if (r.code === "CHOICE_CHANGED") {
        setNotice("changed");
      } else if (r.code === "CHOICE_INVALID") {
        refusedKey.current = docKey;
        setProblems(r.problems);
        setNotice("invalid");
        const first = r.problems.find((p) => p.blocking);
        if (first && steps.includes(first.step)) setStep(first.step);
      } else {
        const why = getErrorMessage(e);
        toast.error(why ? `${t("choices.errors.saveFailed")} ${why}` : t("choices.errors.saveFailed"));
      }
    }
  };

  const reload = async () => {
    loadedRev.current = null;
    setNotice(null);
    await loaded.refetch();
  };

  if (!doc) {
    return (
      <div className="grid place-items-center py-16" aria-busy>
        <DialogTitle className="sr-only">{t("choices.edit")}</DialogTitle>
        <DialogDescription className="sr-only">{t("choices.edit")}</DialogDescription>
        <Spinner />
      </div>
    );
  }

  const stepProps = { doc, update, problems, readOnly, lookups, itemId, existing };
  const stepLabel = (s: RailStep) => t(`choices.steps.${s === "used_on" ? "usedOn" : s}`);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{existing ? t("choices.edit") : t("choices.new")}</DialogTitle>
        <DialogDescription>{doc.name || stepLabel(current)}</DialogDescription>
      </DialogHeader>

      {notice === "changed" ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm" data-notice="changed">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">{t("choices.errors.CHOICE_CHANGED")}</span>
          <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
            {t("choices.errors.reload")}
          </Button>
        </div>
      ) : null}
      {notice === "invalid" ? (
        <div role="alert" className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm" data-notice="invalid">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          {t("choices.errors.CHOICE_INVALID")}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[11rem_minmax(0,1fr)_17rem]">
        <nav aria-label={t("choices.title")} className="min-w-0">
          <ol className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {steps.map((s, i) => {
              const problem = s !== "review" && byStep[s].some((p) => p.blocking);
              const warn = s !== "review" && !problem && byStep[s].length > 0;
              const isChanged = s !== "review" && changed.has(s);
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => setStep(s)}
                    aria-current={s === current ? "step" : undefined}
                    data-rail-step={s}
                    className={cn("flex w-full items-center gap-2 whitespace-nowrap rounded-md px-2 py-1.5 text-start text-sm", s === current ? "bg-primary/10 font-medium" : "hover:bg-muted")}
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-full border text-xs">{i + 1}</span>
                    <span className="flex-1">{stepLabel(s)}</span>
                    {problem ? <span data-problem-dot role="img" aria-label={t("choices.problem.unknown")} className="size-2 rounded-full bg-destructive" /> : null}
                    {warn ? <span data-warning-dot className="size-2 rounded-full border border-foreground/50" aria-hidden /> : null}
                    {isChanged ? <span data-changed-dot role="img" aria-label={t("choices.actions.changed")} title={t("choices.actions.changed")} className="size-2 rounded-full bg-primary" /> : null}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="min-w-0 space-y-4">
          {current === "kind" ? (
            <StepKind {...stepProps} templates={templatesQ.data ?? []} summaries={summariesQ.data ?? []} onTemplate={applyTemplate} onCopy={(id) => void applyCopy(id)} ownerItemName={ownerItemName} />
          ) : null}
          {current === "options" ? <StepOptions {...stepProps} /> : null}
          {current === "amount" ? <StepAmount {...stepProps} /> : null}
          {current === "prices" ? <StepPrices {...stepProps} /> : null}
          {current === "stock" ? <StepStock {...stepProps} /> : null}
          {current === "used_on" ? <StepUsedOn {...stepProps} /> : null}
          {current === "review" ? (
            <StepReview doc={doc} problems={problems} preview={previewData} previewLoading={previewLoading} previewFailed={previewFailed} lookups={lookups} steps={steps} onEdit={setStep} />
          ) : null}
        </div>

        {current !== "review" ? <PreviewPane className="md:col-span-2 lg:col-span-1" preview={previewData} loading={previewLoading} failed={previewFailed} /> : null}
      </div>

      <DialogFooter className="mt-2 gap-2 sm:justify-between">
        <Button type="button" variant="ghost" onClick={requestClose} data-action="cancel">
          {t("choices.actions.cancel")}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={at <= 0} onClick={() => setStep(steps[at - 1])}>
            {t("choices.actions.back")}
          </Button>
          {at < steps.length - 1 ? (
            <Button type="button" variant="outline" disabled={blockingHere} onClick={() => setStep(steps[at + 1])}>
              {t("choices.actions.next")}
            </Button>
          ) : null}
          {!readOnly ? (
            <Button type="button" disabled={!canSave} onClick={() => void doSave()}>
              {saving ? t("choices.actions.saving") : t("choices.actions.save")}
            </Button>
          ) : null}
        </div>
      </DialogFooter>
    </>
  );
}
