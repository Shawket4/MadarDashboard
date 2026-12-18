import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Info } from "lucide-react";

import { cn } from "@/lib/utils";
import { itemNameOfProblem, type ChoiceDoc, type Problem } from "./choice-doc";

/** The sentence of a problem code: `choices.problem.<code>`, else "unknown"; `{{item}}` from the field's drink. */
export function useProblemText(doc: ChoiceDoc) {
  const { t, i18n } = useTranslation();
  return (p: Problem): string =>
    t([`choices.problem.${p.code}`, "choices.problem.unknown"], { item: itemNameOfProblem(doc, p.field, i18n.language) });
}

/** Problems under a field or a step: red for blocking, plain ink with a warning mark for the rest. */
export function ProblemList({ doc, problems, className }: { doc: ChoiceDoc; problems: Problem[]; className?: string }) {
  const text = useProblemText(doc);
  if (problems.length === 0) return null;
  return (
    <ul className={cn("space-y-1", className)}>
      {problems.map((p, i) => (
        <li
          key={`${p.field}:${p.code}:${i}`}
          role={p.blocking ? "alert" : undefined}
          data-problem={p.code}
          className={cn("flex items-start gap-1.5 text-sm", p.blocking ? "text-destructive" : "text-muted-foreground")}
        >
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{text(p)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A quiet note with an info mark (the swap explanation, the precedence rule). */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-1.5 text-sm text-muted-foreground", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** One radio row: the label, a hint after it. */
export function RadioRow({
  name,
  checked,
  onChange,
  disabled,
  label,
  hint,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <label className={cn("flex items-start gap-2 rounded-md border p-3 text-sm", checked && "border-primary bg-primary/5", disabled && "opacity-60")}>
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="mt-1 size-4 accent-[var(--color-primary)]" />
      <span className="min-w-0 flex-1">
        <span className="font-medium">{label}</span>
        {hint ? <span className="ms-2 text-muted-foreground">{hint}</span> : null}
        {children}
      </span>
    </label>
  );
}

export function StepHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-base font-semibold">{children}</h3>;
}
