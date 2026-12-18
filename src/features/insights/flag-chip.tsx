import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BellOff, Wrench, X } from "lucide-react";

import type { Signal } from "@/data/api/generated/models";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StatusPill } from "@/components/app/status-pill";
import { SIGNAL_TONE, signalLabel, signalReason } from "./signals";
import { useNavIntent, type NavTarget } from "@/lib/prefetch/nav-context";

/**
 * One advisory flag as a compact chip. Clicking opens a popover with the
 * plain-language reason and three actions: Fix (deep link to the fix surface,
 * recorded as `acted`), Dismiss and Snooze (both suppress server-side).
 */
export function FlagChip({
  signal,
  onFix,
  fixTarget,
  onDecide,
  busy,
}: {
  signal: Signal;
  /** Record `acted` (fire-and-forget) then navigate to the fix surface. */
  onFix: (signal: Signal) => void;
  /** Where Fix lands, so its data warms on intent. */
  fixTarget?: (signal: Signal) => NavTarget;
  /** POST the decision, then invalidate so the signal disappears. */
  onDecide: (signal: Signal, action: "dismissed" | "snoozed") => Promise<void>;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const nav = useNavIntent();
  const [open, setOpen] = useState(false);

  const decide = async (action: "dismissed" | "snoozed") => {
    await onDecide(signal, action);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="shrink-0 cursor-pointer rounded-full transition-opacity duration-fast hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <StatusPill tone={SIGNAL_TONE[signal.kind] ?? "neutral"} size="sm">
            {signalLabel(t, signal.kind, signal.params)}
          </StatusPill>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-72 space-y-3">
        <p className="text-sm leading-relaxed">{signalReason(t, signal)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy} {...nav(fixTarget?.(signal) ?? null)} onClick={() => onFix(signal)}>
            <Wrench className="size-3.5" />
            {t("insights.actions.fix", "Fix")}
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void decide("dismissed")}>
            <X className="size-3.5" />
            {t("insights.actions.dismiss", "Dismiss")}
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void decide("snoozed")}>
            <BellOff className="size-3.5" />
            {t("insights.actions.snooze", "Snooze")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
