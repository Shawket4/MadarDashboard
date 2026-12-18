import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * The one home of truncated text (CSS ellipsis or line clamp). It renders the
 * same element a bare `truncate` would, so layout is unchanged; only when the
 * text is really cut does pressing or hovering it show the full text.
 *
 * - Mouse: hover shows the tooltip. Keyboard: focus does, when the element is
 *   focusable.
 * - Touch: a tap shows it when the text is NOT inside a control. Inside a link
 *   or button the tap keeps its job (it is never stopped or prevented); the
 *   full text is then on hover / long-press only.
 * - Uncut text gets no tooltip. The element's text is already the full text for
 *   screen readers, so no aria-label is added.
 *
 * Money is never truncated: do not wrap a money amount here (let it wrap or
 * scale down instead, see StatValue).
 */
export interface OverflowTextProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  children?: React.ReactNode;
  /** Element to render. Default `span`. */
  as?: React.ElementType;
  /** Clamp to this many lines (adds `line-clamp-N`) instead of one-line ellipsis. */
  lines?: number;
  /** Overrides the bubble; default is the element's own text. */
  tooltip?: string;
}

const CLAMP: Record<number, string> = {
  1: "line-clamp-1",
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
  5: "line-clamp-5",
  6: "line-clamp-6",
};

const INTERACTIVE = "a,button,[role=button],[role=link],input,label,summary";
const TAP_GUARD_MS = 500;
const TAP_CLOSE_MS = 3500;

/** True when the browser is hiding part of the text. */
export function isCut(el: HTMLElement): boolean {
  return el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
}

export function OverflowText({
  children,
  as: Comp = "span",
  lines,
  tooltip,
  className,
  onPointerUp,
  ...rest
}: OverflowTextProps) {
  const ref = React.useRef<HTMLElement | null>(null);
  const [open, setOpen] = React.useState(false);
  const [label, setLabel] = React.useState("");
  const tappedAt = React.useRef(0);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(closeTimer.current), []);

  // Cut text can become uncut (resize): drop an open bubble.
  React.useEffect(() => {
    const el = ref.current;
    if (!open || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (!isCut(el)) setOpen(false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const reveal = (): boolean => {
    const el = ref.current;
    if (!el || !isCut(el)) return false;
    setLabel(tooltip ?? el.textContent ?? "");
    return true;
  };

  const onOpenChange = (next: boolean) => {
    if (!next) {
      // The click that follows a tap would close it again at once.
      if (Date.now() - tappedAt.current < TAP_GUARD_MS) return;
      setOpen(false);
      return;
    }
    if (reveal()) setOpen(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    onPointerUp?.(e);
    if (e.pointerType !== "touch") return;
    const el = ref.current;
    if (!el || el.closest(INTERACTIVE)) return;
    if (!reveal()) return;
    tappedAt.current = Date.now();
    setOpen(true);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), TAP_CLOSE_MS);
  };

  return (
    <TooltipPrimitive.Provider delayDuration={300}>
      <Tooltip open={open} onOpenChange={onOpenChange}>
        <TooltipTrigger asChild>
          <Comp
            ref={ref}
            {...rest}
            onPointerUp={handlePointerUp}
            className={cn(lines && lines > 1 ? CLAMP[lines] ?? `line-clamp-${lines}` : "truncate", className)}
          >
            {children}
          </Comp>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs break-words" dir="auto">
          {label}
        </TooltipContent>
      </Tooltip>
    </TooltipPrimitive.Provider>
  );
}
