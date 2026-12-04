import { useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { fmtNumber } from "@/lib/format";
import { goToPage, pageSizes, type PagingView } from "@/lib/paging";
import { intent } from "@/lib/prefetch/intent";
import { cn } from "@/lib/utils";

/**
 * THE pager: the one control under every paged list (tables and card grids),
 * drawn from madar-paging's view (`lib/paging` `pagingView`). It computes
 * nothing itself: the page count, the numbered window, the range and what a
 * typed page means are the shared rule's.
 *
 * - Wide: rows per page, the range ("26–50 of 1,240"), numbered pages with
 *   gaps (`‹ 1 2 [3] 4 5 … 50 ›`) and a "Go to page" field.
 * - Narrow (a phone, or a container too tight for the row): rows per page,
 *   "Page 3 of 50", Previous and Next.
 *
 * Figures are Latin digits in both languages (`fmtNumber`), each isolated so
 * a range reads 26–50 in Arabic too; the arrows point the reading way.
 */
export interface PagerProps {
  view: PagingView;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  /** Warm a page's read on intent (hover after a pause, focus, pointerdown): Next and the numbers call it. */
  onPrefetchPage?: (page: number) => void;
  /** Force the layout (tests, a list that knows it is in a tight column). Default: by screen and by the row's own width. */
  narrow?: boolean;
  className?: string;
}

/** Below this the row itself is too tight for numbers and a field, whatever the screen. */
const WIDE_MIN = 640;

/** A figure that keeps its own direction inside Arabic text (LRI … PDI). */
const ltr = (s: string) => `⁦${s}⁩`;

/**
 * Whether a list shows its pager: when it has more than one page, or enough
 * rows that another size would change what is on screen. A short list (ten
 * rows or fewer on one page) carries no control at all.
 */
export const pagerShows = (view: PagingView, smallest = pageSizes()[0] ?? 10): boolean =>
  view.page > 1 || view.has_next || (view.total ?? view.to) > smallest;

export function Pager({ view, onPageChange, onSizeChange, onPrefetchPage, narrow, className }: PagerProps) {
  const { t } = useTranslation();
  const uid = useId();
  const isMobile = useIsMobile();

  // A table in a side sheet or a narrow column on a wide screen: by its own width.
  const ref = useRef<HTMLElement>(null);
  const [tight, setTight] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const w = el.clientWidth;
      // 0 = not laid out (jsdom, a hidden tab): the screen decides.
      if (w > 0) setTight(w < WIDE_MIN);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const compact = narrow ?? (isMobile || tight);

  const [typed, setTyped] = useState("");
  const [rejected, setRejected] = useState(false);

  const sizes = pageSizes();
  const go = (page: number) => {
    if (page !== view.page) onPageChange(page);
  };
  const warm = (page: number) => (onPrefetchPage ? intent(`${uid}:${page}`, () => onPrefetchPage(page)) : null);

  const submitGoTo = () => {
    const page = goToPage(typed, view.last_page);
    if (page === null) {
      // Not a whole number: rejected, and the list stays where it is.
      setRejected(true);
      return;
    }
    setRejected(false);
    setTyped("");
    go(page);
  };

  const sizePicker = (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className={compact ? "sr-only" : undefined}>{t("common.pager.rowsPerPage", "Rows per page")}</span>
      <Select value={String(view.size)} onValueChange={(v) => onSizeChange(Number(v))}>
        <SelectTrigger size="sm" className="font-mono tabular-nums" aria-label={t("common.pager.rowsPerPage", "Rows per page")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start">
          {sizes.map((s) => (
            <SelectItem key={s} value={String(s)} className="font-mono tabular-nums">
              {fmtNumber(s)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );

  const range = ltr(`${fmtNumber(view.from)}–${fmtNumber(view.to)}`);
  const rangeLabel =
    view.total === null
      ? range
      : t("common.pager.range", { range, total: ltr(fmtNumber(view.total)), defaultValue: "{{range}} of {{total}}" });
  const pageLabel =
    view.page_count === null
      ? t("common.pager.pageOnly", { page: ltr(fmtNumber(view.page)), defaultValue: "Page {{page}}" })
      : t("common.page", {
          current: ltr(fmtNumber(view.page)),
          total: ltr(fmtNumber(view.page_count)),
          defaultValue: "Page {{current}} of {{total}}",
        });

  const previous = (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={() => go(view.page - 1)}
      disabled={!view.has_prev}
      aria-label={t("common.previous", "Previous")}
    >
      <ChevronLeft className="rtl:rotate-180" />
    </Button>
  );
  const next = (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={() => go(view.page + 1)}
      {...(view.has_next ? warm(view.page + 1) : null)}
      disabled={!view.has_next}
      aria-label={t("common.next", "Next")}
    >
      <ChevronRight className="rtl:rotate-180" />
    </Button>
  );

  return (
    <nav
      ref={ref}
      data-slot="pager"
      data-layout={compact ? "narrow" : "wide"}
      aria-label={t("common.pager.label", "Pagination")}
      className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        {sizePicker}
        <p data-slot="pager-range" aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
          {compact ? pageLabel : rangeLabel}
        </p>
      </div>

      {compact ? (
        <div className="flex items-center gap-2">
          {previous}
          {next}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-1">
            {previous}
            <ol className="flex items-center gap-1">
              {view.window.map((slot, i) =>
                slot === 0 ? (
                  // A gap: pages left out (never fewer than two).
                  <li key={`gap-${i}`} aria-hidden className="w-8 text-center text-sm text-muted-foreground select-none">
                    …
                  </li>
                ) : (
                  <li key={slot}>
                    <Button
                      variant={slot === view.page ? "default" : "ghost"}
                      size="icon-sm"
                      className="w-auto min-w-8 px-2 font-mono tabular-nums"
                      aria-current={slot === view.page ? "page" : undefined}
                      aria-label={t("common.pager.pageOnly", { page: fmtNumber(slot), defaultValue: "Page {{page}}" })}
                      onClick={() => go(slot)}
                      {...(slot === view.page ? null : warm(slot))}
                    >
                      {fmtNumber(slot)}
                    </Button>
                  </li>
                ),
              )}
            </ol>
            {next}
          </div>
          {view.last_page > 1 ? (
            <form
              className="flex items-center gap-2"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submitGoTo();
              }}
            >
              <label htmlFor={`${uid}-goto`} className="text-sm whitespace-nowrap text-muted-foreground">
                {t("common.pager.goTo", "Go to page")}
              </label>
              <Input
                id={`${uid}-goto`}
                inputMode="numeric"
                autoComplete="off"
                dir="ltr"
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  setRejected(false);
                }}
                aria-invalid={rejected || undefined}
                aria-describedby={rejected ? `${uid}-goto-error` : undefined}
                className="h-8 w-16 text-center font-mono tabular-nums"
              />
              {rejected ? (
                <span id={`${uid}-goto-error`} role="alert" className="text-sm text-destructive">
                  {t("common.pager.goToInvalid", "Enter a page number")}
                </span>
              ) : null}
            </form>
          ) : null}
        </div>
      )}
    </nav>
  );
}
