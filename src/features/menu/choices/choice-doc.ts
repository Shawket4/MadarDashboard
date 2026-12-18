/**
 * The choice document the new editor edits (`GET|PUT /choices/{id}`), as the
 * contract's JSON (snake_case, piastres on the wire) and the pure helpers the
 * six steps share. Nothing here talks to the API. Types mirror madar-shared's
 * `madar_catalog::choice` (doc.rs, check.rs, preview.rs, template.rs) exactly.
 */

export type ChoiceKind = "list" | "amount";
export type TemplateKey = "milk" | "beans" | "extras" | "sugar" | "espresso";
export type StockEffect = "none" | "recipe" | "replace";
export type Untouched = "sell_start" | "sell_none";
export type StepName = "kind" | "options" | "amount" | "prices" | "stock" | "used_on";
/** The rail: the problem steps plus the review page. */
export type RailStep = StepName | "review";

export interface PickRule {
  min: number;
  max?: number | null;
}
export interface Level {
  label: string;
  label_ar?: string | null;
  amount: number;
}
export interface RecipeLine {
  ingredient_id: string;
  quantity: number;
  size_label?: string | null;
}
export interface AmountRule {
  min: number;
  max: number;
  step: number;
  start: number;
  unit?: string | null;
  unit_ar?: string | null;
  if_untouched: Untouched;
  stops: Level[];
  price_per_unit: number;
  unit_recipe: RecipeLine[];
  unit_option_id?: string | null;
}
export interface ChoiceOption {
  id: string;
  name: string;
  name_ar?: string | null;
  price: number;
  is_active: boolean;
  staff_default: boolean;
  pours_ingredient_id?: string | null;
  takes_out_ingredient_id?: string | null;
  recipe: RecipeLine[];
  sale_record?: "addon" | "optional" | null;
}
export interface SizeSetting {
  label: string;
  start?: number | null;
  max?: number | null;
}
export interface UsedOn {
  item_id: string;
  sort: number;
  offers_all: boolean;
  offered_option_ids: string[];
  pick?: PickRule | null;
  sizes: SizeSetting[];
  stops?: Level[] | null;
  item_name?: string | null;
  item_name_ar?: string | null;
  category_id?: string | null;
  size_labels?: string[];
}
export interface BranchSetting {
  branch_id: string;
  stops: Level[];
}
export type Channel = "in_mall" | "outside" | "umbrella" | "pickup";
export const CHANNELS: Channel[] = ["in_mall", "outside", "umbrella", "pickup"];
export interface OptionPrice {
  option_id: string;
  branch_id?: string | null;
  channel?: Channel | null;
  price?: number | null;
  is_available?: boolean | null;
}
export interface ChoiceFacts {
  sold: boolean;
  till_type?: string | null;
  legacy_private: boolean;
}
export interface ChoiceDoc {
  id?: string | null;
  revision?: string | null;
  name: string;
  name_ar?: string | null;
  kind: ChoiceKind;
  template?: TemplateKey | null;
  owner_item_id?: string | null;
  is_active: boolean;
  sort: number;
  pick?: PickRule | null;
  amount?: AmountRule | null;
  stock: { effect: StockEffect; category_id?: string | null };
  options: ChoiceOption[];
  used_on: UsedOn[];
  branches: BranchSetting[];
  prices: OptionPrice[];
  facts?: ChoiceFacts | null;
}

export interface Problem {
  step: StepName;
  field: string;
  code: string;
  blocking: boolean;
}
export interface PreviewRow {
  option_id?: string | null;
  label: string;
  price?: number | null;
  amount?: number | null;
}
export interface PreviewDial {
  min: number;
  max: number;
  step: number;
  start: number;
  unit?: string | null;
  stops: Level[];
}
export interface PreviewSheet {
  title: string;
  caption: string;
  min?: number | null;
  max?: number | null;
  required: boolean;
  rows: PreviewRow[];
  dial?: PreviewDial | null;
}
export interface PreviewSheets {
  till: PreviewSheet;
  storefront: PreviewSheet;
  receipt_lines: string[];
}
export interface StockSampleLine {
  item_id: string;
  item_name: string;
  size_label?: string | null;
  ingredient_id: string;
  ingredient_name: string;
  quantity: number;
  unit: string;
}
export interface ChoicePreview {
  sheets: PreviewSheets;
  problems: Problem[];
  stock_sample: StockSampleLine[];
}
export interface TemplateOffer {
  key: TemplateKey;
  kind: ChoiceKind;
  fits: boolean;
  reason?: string | null;
  doc?: ChoiceDoc | null;
}
export interface ChoiceSummary {
  id: string;
  name: string;
  name_ar?: string | null;
  kind: ChoiceKind;
  template?: TemplateKey | null;
  owner_item_id?: string | null;
  is_active: boolean;
  effect: StockEffect;
  option_count: number;
  used_on_count: number;
  sold: boolean;
  legacy_private: boolean;
  till_type?: string | null;
}

// ── Ids ───────────────────────────────────────────────────────────────────────

/** The CLIENT makes a new option's id (a v4 uuid): prices and allow-lists in the same document name it. */
export const newOptionId = (): string => crypto.randomUUID();

// ── Empty documents ──────────────────────────────────────────────────────────

export const emptyAmount = (): AmountRule => ({
  min: 0,
  max: 10,
  step: 1,
  start: 0,
  unit: "",
  unit_ar: "",
  if_untouched: "sell_start",
  stops: [],
  price_per_unit: 0,
  unit_recipe: [],
});

export const newOption = (name = ""): ChoiceOption => ({
  id: newOptionId(),
  name,
  name_ar: "",
  price: 0,
  is_active: true,
  staff_default: false,
  recipe: [],
});

/** A blank choice of a kind: a list starts with one empty row and "Exactly one". */
export const emptyDoc = (kind: ChoiceKind = "list", ownerItemId?: string | null): ChoiceDoc => ({
  name: "",
  name_ar: "",
  kind,
  is_active: true,
  sort: 0,
  ...(kind === "list" ? { pick: { min: 1, max: 1 }, options: [newOption()] } : { amount: emptyAmount(), options: [] }),
  stock: { effect: "none" },
  used_on: [],
  branches: [],
  prices: [],
  ...(ownerItemId ? { owner_item_id: ownerItemId } : {}),
});

/** The kind a document is, with the other kind's fields cleared (switching asks first). */
export const switchKind = (doc: ChoiceDoc, kind: ChoiceKind): ChoiceDoc => {
  if (doc.kind === kind) return doc;
  const base = emptyDoc(kind, doc.owner_item_id);
  return {
    ...base,
    id: doc.id,
    revision: doc.revision,
    name: doc.name,
    name_ar: doc.name_ar,
    is_active: doc.is_active,
    sort: doc.sort,
    // Where it is used stays; the per-drink settings of the old kind go.
    used_on: doc.used_on.map((u) => ({ ...u, offers_all: true, offered_option_ids: [], pick: null, sizes: [], stops: null })),
    facts: doc.facts,
  };
};

/** A copy of another choice: no ids, no revision, no usage, fresh option ids (prices follow). */
export const copyOf = (src: ChoiceDoc): ChoiceDoc => {
  const ids = new Map(src.options.map((o) => [o.id, newOptionId()]));
  const { id: _id, revision: _rev, facts: _facts, owner_item_id: _owner, ...rest } = src;
  return {
    ...rest,
    template: null,
    options: src.options.map((o) => ({ ...o, id: ids.get(o.id) as string, sale_record: null })),
    prices: src.prices.filter((p) => ids.has(p.option_id)).map((p) => ({ ...p, option_id: ids.get(p.option_id) as string })),
    amount: src.amount ? { ...src.amount, unit_option_id: null } : src.amount,
    used_on: [],
    branches: [],
  };
};

// ── Which steps a document has ───────────────────────────────────────────────

/** The steps in order. `stock` is left out when the shop does not count stock. */
export const stepsOf = (doc: ChoiceDoc, withStock = true): RailStep[] => {
  const steps: RailStep[] = ["kind", doc.kind === "list" ? "options" : "amount", "prices"];
  if (withStock) steps.push("stock");
  steps.push("used_on", "review");
  return steps;
};

// ── Pick rule presets ────────────────────────────────────────────────────────

export type PickPreset = "exactly_one" | "one_at_most" | "any" | "between";

export const presetOf = (pick: PickRule | null | undefined): PickPreset => {
  const min = pick?.min ?? 0;
  const max = pick?.max ?? null;
  if (min === 1 && max === 1) return "exactly_one";
  if (min === 0 && max === 1) return "one_at_most";
  if (min === 0 && max === null) return "any";
  return "between";
};

/** The rule a preset writes; "between" keeps the numbers already there (or 1 and 2). */
export const pickOf = (preset: PickPreset, current?: PickRule | null): PickRule => {
  switch (preset) {
    case "exactly_one":
      return { min: 1, max: 1 };
    case "one_at_most":
      return { min: 0, max: 1 };
    case "any":
      return { min: 0, max: null };
    case "between": {
      const min = current && current.min >= 1 ? current.min : 1;
      const max = current?.max != null && current.max >= min && current.max !== 1 ? current.max : Math.max(min, 2);
      return { min, max };
    }
  }
};

/** A choice that replaces an ingredient is one or none: only these two presets fit. */
export const replaceAllows = (preset: PickPreset): boolean => preset === "exactly_one" || preset === "one_at_most";

/** The staff-drink allowance is asked only on a required list (min >= 1). */
export const staffDefaultApplies = (doc: ChoiceDoc): boolean => doc.kind === "list" && (doc.pick?.min ?? 0) >= 1;

/** Exactly one option is the staff default (or none). */
export const withStaffDefault = (doc: ChoiceDoc, optionId: string | null): ChoiceDoc => ({
  ...doc,
  options: doc.options.map((o) => ({ ...o, staff_default: optionId !== null && o.id === optionId })),
});

/** Make the pick rule fit a `replace` choice (one or none), keeping "Exactly one" when it already is. */
export const withReplaceRule = (doc: ChoiceDoc): ChoiceDoc =>
  doc.kind === "list" && !replaceAllows(presetOf(doc.pick))
    ? // As the server's swap trigger does: one at most, required only if it already was.
      { ...doc, pick: pickOf((doc.pick?.min ?? 0) >= 1 ? "exactly_one" : "one_at_most") }
    : doc;

// ── Money and numbers ────────────────────────────────────────────────────────

/** Piastres → the text of a price box ("15.00"). */
export const piastresToText = (p: number | null | undefined): string => ((p ?? 0) / 100).toFixed(2);

/** The text of a price box → piastres; null when it is not a number or below 0. */
export const textToPiastres = (s: string): number | null => {
  const clean = s.trim().replace(",", ".");
  if (clean === "" || !/^\d*\.?\d*$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};

/** A number from a box; null when empty or not a number. */
export const numberOf = (s: string): number | null => {
  const clean = s.trim().replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
};

/** What `n` units cost: every started unit, rounded half up to a piastre. */
export const costOfUnits = (units: number, perUnit: number): number => Math.round(units * perUnit);

/** An amount as it reads on a dial ("18", "17.5"). */
export const amountText = (n: number): string => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

// ── Problems ─────────────────────────────────────────────────────────────────

/** Problems grouped by their step (the rail's dots). */
export const problemsByStep = (problems: Problem[]): Record<StepName, Problem[]> => {
  const out: Record<StepName, Problem[]> = { kind: [], options: [], amount: [], prices: [], stock: [], used_on: [] };
  for (const p of problems) (out[p.step] ?? (out[p.step] = [])).push(p);
  return out;
};

export const blockingOf = (problems: Problem[]): Problem[] => problems.filter((p) => p.blocking);

/** The rail step a problem belongs to ("amount" and "options" are one rail slot per kind). */
export const hasBlocking = (problems: Problem[], step: StepName): boolean => problems.some((p) => p.blocking && p.step === step);

/** The drink a problem's `field` points at (`used_on[2].sizes[0].max` → the third drink), for `{{item}}`. */
export const itemNameOfProblem = (doc: ChoiceDoc, field: string, lang: string): string => {
  const m = /^used_on\[(\d+)\]/.exec(field);
  const u = m ? doc.used_on[Number(m[1])] : undefined;
  if (!u) return "";
  return (lang === "ar" ? u.item_name_ar || u.item_name : u.item_name) ?? "";
};

/** Problems of one field path or below it (`options[1]` covers `options[1].name`). */
export const problemsOfField = (problems: Problem[], field: string): Problem[] =>
  problems.filter((p) => p.field === field || p.field.startsWith(`${field}.`) || p.field.startsWith(`${field}[`));

// ── What changed ─────────────────────────────────────────────────────────────

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The steps whose part of the document differs from the saved one (the rail marks them). */
export const changedSteps = (saved: ChoiceDoc | null, doc: ChoiceDoc): StepName[] => {
  if (!saved) return [];
  const out: StepName[] = [];
  const stripPrice = (o: ChoiceOption) => ({ ...o, price: 0, recipe: [], pours_ingredient_id: null, takes_out_ingredient_id: null });
  if (saved.name !== doc.name || (saved.name_ar ?? "") !== (doc.name_ar ?? "") || saved.kind !== doc.kind) out.push("kind");
  if (doc.kind === "list") {
    if (!same(saved.options.map(stripPrice), doc.options.map(stripPrice)) || !same(saved.pick, doc.pick)) out.push("options");
  } else {
    const strip = (a?: AmountRule | null) => (a ? { ...a, price_per_unit: 0, unit_recipe: [] } : a);
    if (!same(strip(saved.amount), strip(doc.amount))) out.push("amount");
  }
  const priceOf = (d: ChoiceDoc) => ({ o: d.options.map((o) => [o.id, o.price]), p: d.prices, u: d.amount?.price_per_unit });
  if (!same(priceOf(saved), priceOf(doc))) out.push("prices");
  const stockOf = (d: ChoiceDoc) => ({
    s: d.stock,
    o: d.options.map((o) => [o.id, o.recipe, o.pours_ingredient_id ?? null, o.takes_out_ingredient_id ?? null]),
    u: d.amount?.unit_recipe,
  });
  if (!same(stockOf(saved), stockOf(doc))) out.push("stock");
  if (!same({ u: saved.used_on, b: saved.branches }, { u: doc.used_on, b: doc.branches })) out.push("used_on");
  return out;
};

/** Where the unsaved change is: any difference at all (also fields no step owns: is_active). */
export const isDirty = (saved: ChoiceDoc | null, doc: ChoiceDoc): boolean => !same(saved, doc);

// ── Where it is used ─────────────────────────────────────────────────────────

export const newUsedOn = (item: { id: string; name: string; name_ar?: string | null; category_id?: string | null }, sort: number): UsedOn => ({
  item_id: item.id,
  sort,
  offers_all: true,
  offered_option_ids: [],
  pick: null,
  sizes: [],
  stops: null,
  item_name: item.name,
  item_name_ar: item.name_ar ?? null,
  category_id: item.category_id ?? null,
  size_labels: [],
});

export const toggleDrinks = (
  doc: ChoiceDoc,
  items: { id: string; name: string; name_ar?: string | null; category_id?: string | null }[],
  on: boolean,
): ChoiceDoc => {
  const ids = new Set(items.map((i) => i.id));
  if (!on) return { ...doc, used_on: doc.used_on.filter((u) => !ids.has(u.item_id)) };
  const have = new Set(doc.used_on.map((u) => u.item_id));
  const add = items.filter((i) => !have.has(i.id));
  return { ...doc, used_on: [...doc.used_on, ...add.map((i, k) => newUsedOn(i, doc.used_on.length + k))] };
};

/** Tick state of a group of drinks. */
export const tickState = (doc: ChoiceDoc, itemIds: string[]): boolean | "indeterminate" => {
  const have = new Set(doc.used_on.map((u) => u.item_id));
  const n = itemIds.filter((id) => have.has(id)).length;
  return n === 0 ? false : n === itemIds.length ? true : "indeterminate";
};

/** Which of the choice's own levels a drink shows: "choice" (same), or its own list. */
export const levelSource = (u: UsedOn): "choice" | "own" => (u.stops == null ? "choice" : "own");

// ── Keeping the draft consistent ─────────────────────────────────────────────

/**
 * Rules the editor keeps while you type: a replace choice is one or none, the
 * staff default exists only on a required list, and a replace choice's category
 * is dropped when the effect is not replace.
 */
export const normalizeDoc = (doc: ChoiceDoc): ChoiceDoc => {
  let d = doc;
  if (d.stock.effect === "replace") d = withReplaceRule(d);
  else if (d.stock.category_id) d = { ...d, stock: { ...d.stock, category_id: null } };
  return d;
};

/** Decimals the dial shows: one if any number has a tenth, else none (the server derives the same). */
export const decimalsOf = (a: Pick<AmountRule, "min" | "max" | "step" | "start">): 0 | 1 =>
  [a.min, a.max, a.step, a.start].some((n) => Math.abs(n - Math.round(n)) > 1e-9) ? 1 : 0;

/** The numbers a dial stops on, from `min` to `max` (at most `cap`). */
export const dialValues = (a: Pick<AmountRule, "min" | "max" | "step">, cap = 200): number[] => {
  if (!(a.step > 0) || !(a.max >= a.min)) return [];
  const out: number[] = [];
  for (let i = 0; i < cap; i++) {
    const n = Math.round((a.min + i * a.step) * 1000) / 1000;
    if (n > a.max + 1e-9) break;
    out.push(n);
  }
  return out;
};

/** A document without one option: its prices and its place in every drink's allow-list go too. */
export const withoutOption = (doc: ChoiceDoc, optionId: string): ChoiceDoc => ({
  ...doc,
  options: doc.options.filter((o) => o.id !== optionId),
  prices: doc.prices.filter((p) => p.option_id !== optionId),
  used_on: doc.used_on.map((u) => (u.offered_option_ids.includes(optionId) ? { ...u, offered_option_ids: u.offered_option_ids.filter((x) => x !== optionId) } : u)),
});
