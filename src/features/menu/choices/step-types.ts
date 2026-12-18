import type { ChoiceDoc, Problem } from "./choice-doc";
import type { Lookups } from "./lookups";

/** What every step gets: the draft, how to change it, its problems, the lookups. */
export interface StepProps {
  doc: ChoiceDoc;
  update: (change: (d: ChoiceDoc) => ChoiceDoc) => void;
  /** Every problem of the document (a step reads its own and the ones of its fields). */
  problems: Problem[];
  readOnly: boolean;
  lookups: Lookups;
  /** Opened from a drink in Studio. */
  itemId?: string;
  /** A choice that is already saved (kind locking, "changed" marks). */
  existing: boolean;
}
