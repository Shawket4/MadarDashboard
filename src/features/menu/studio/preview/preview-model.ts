import type { ItemDose, StudioAggregate } from "@/data/api/generated/models";
import type { PreviewRequest } from "@/data/api/generated/models";

/** `PreviewRequest.service_mode` values the server accepts (typed as a plain string in the spec). */
export type ServiceMode = "takeaway" | "dine_in";

/** Starts with `/menu-items` so `invalidateStudio` refreshes it after every Studio save. */
export const menuItemPreviewKey = (itemId: string, body: PreviewRequest) => ["/menu-items", itemId, "preview", body] as const;

export interface PreviewOption {
  id: string;
  name: string;
  price: number;
}

export interface PreviewGroup {
  id: string;
  name: string;
  /** Radio-like: picking one replaces the previous pick. */
  single: boolean;
  required: boolean;
  max: number | null;
  options: PreviewOption[];
}

export interface PreviewSelection {
  size: string | null;
  /** Group id → picked option ids. Absent = not touched yet (recipe default applies). */
  picks: Record<string, string[]>;
  /** Item-private optional-field ids. */
  optionals: string[];
  service: ServiceMode;
  quantity: number;
  /** Dose option id → the amount dialled. Absent = not touched (the size's start applies). */
  doses: Record<string, number>;
}

export const EMPTY_SELECTION: PreviewSelection = { size: null, picks: {}, optionals: [], service: "takeaway", quantity: 1, doses: {} };

/** A dose group as the preview dials it for one size: the till's wheel, as a number field. */
export interface PreviewDial {
  groupId: string;
  optionId: string;
  min: number;
  /** The size's own ceiling, else the group's. */
  max: number;
  step: number;
  /** Where the wheel starts for the size: its own amount, else the group's default. */
  start: number;
  places: number;
  unit: string;
  /** Untouched means none: the drink is previewed without it until an amount is typed (`GroupAmount.optional`). */
  optional: boolean;
}

/** The item's doses for `size`, by group id. A dose with no option to sell has no dial. */
export const toPreviewDials = (doses: ItemDose[], size: string | null | undefined): Record<string, PreviewDial> =>
  Object.fromEntries(
    doses.flatMap((d) => {
      if (!d.option_id) return [];
      const max = Math.min((size ? d.max_by_size?.[size] : undefined) ?? d.rule.max, d.rule.max);
      const start = Math.min((size ? d.by_size[size] : undefined) ?? d.rule.default, max);
      const dial: PreviewDial = {
        groupId: d.group_id,
        optionId: d.option_id,
        min: d.rule.min ?? 0,
        max,
        step: d.rule.step ?? 1,
        start,
        places: d.rule.decimals ?? 0,
        unit: d.rule.unit?.trim() || "",
        optional: d.rule.optional ?? false,
      };
      return [[d.group_id, dial] as const];
    }),
  );

/** Offered, active options of each attached group, in the order the POS shows them. */
export const toPreviewGroups = (s: StudioAggregate): PreviewGroup[] =>
  [...s.modifier_groups]
    .sort((a, b) => a.sort - b.sort)
    .map((g) => ({
      id: g.group_id,
      name: g.name,
      single: g.selection_type === "single" || g.max === 1,
      required: g.is_required || g.min > 0,
      max: g.max ?? null,
      options: g.options.filter((o) => o.included && o.is_active).map((o) => ({ id: o.id, name: o.name, price: o.price })),
    }))
    .filter((g) => g.options.length > 0);

/** The ids currently chosen in a group: explicit picks, else the recipe default. */
export const pickedIn = (sel: PreviewSelection, groupId: string, defaults: Record<string, string>): string[] =>
  sel.picks[groupId] ?? (defaults[groupId] ? [defaults[groupId]] : []);

export function togglePick(
  sel: PreviewSelection,
  group: PreviewGroup,
  optionId: string,
  defaults: Record<string, string>,
): PreviewSelection {
  const current = pickedIn(sel, group.id, defaults);
  const on = current.includes(optionId);
  let next: string[];
  if (group.single) {
    next = on ? (group.required ? current : []) : [optionId];
  } else if (on) {
    next = current.filter((id) => id !== optionId);
  } else {
    next = group.max != null && current.length >= group.max ? current : [...current, optionId];
  }
  return { ...sel, picks: { ...sel.picks, [group.id]: next } };
}

export const toggleOptional = (sel: PreviewSelection, id: string): PreviewSelection => ({
  ...sel,
  optionals: sel.optionals.includes(id) ? sel.optionals.filter((x) => x !== id) : [...sel.optionals, id],
});

export function toPreviewBody(
  sel: PreviewSelection,
  groups: PreviewGroup[],
  defaults: Record<string, string>,
  dials: Record<string, PreviewDial> = {},
): PreviewRequest {
  // A dose is dialled, never ticked: its option travels in `doses` with its
  // amount, and only once someone has dialled it. Untouched, the server makes
  // the drink at the size's start, as it does for a sale that says nothing.
  const option_ids = [...groups.filter((g) => !dials[g.id]).flatMap((g) => pickedIn(sel, g.id, defaults)), ...sel.optionals];
  const doses = Object.values(dials).flatMap((d) => {
    const amount = sel.doses[d.optionId];
    return typeof amount === "number" && Number.isFinite(amount) ? [{ option_id: d.optionId, amount: Math.min(amount, d.max) }] : [];
  });
  return {
    ...(sel.size ? { size_label: sel.size } : {}),
    option_ids,
    quantity: Math.max(1, Math.floor(sel.quantity) || 1),
    service_mode: sel.service,
    ...(doses.length > 0 ? { doses } : {}),
  };
}
