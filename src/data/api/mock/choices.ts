/**
 * The choices API under `dev:mock` and in tests: an in-memory store, answering
 * like contract §2 (`/choices*`, `/choice-templates`). A document is stored
 * whole; a save answers the saved document with a fresh `revision`; an empty
 * name or a list without options is a 422 `CHOICE_INVALID` with problems; a
 * stale `revision` is a 409 `CHOICE_CHANGED`. A reload re-seeds it.
 *
 * `mockChoices.off = true` makes `GET /choice-templates` answer 404, like a
 * backend that has no choices API yet: the dashboard must then keep the old
 * group editor (the feature probe).
 */
import { http, HttpResponse } from "msw";

import type { ChoiceDoc, ChoicePreview, ChoiceSummary, Problem, TemplateOffer } from "@/features/menu/choices/choice-doc";
import { emptyAmount } from "@/features/menu/choices/choice-doc";

export const mockChoices = { off: false };

let clock = 1;
const stamp = () => `rev-${clock++}`;

const seed = (): ChoiceDoc[] => [
  {
    id: "ch_milk",
    revision: stamp(),
    name: "Milk",
    name_ar: "اللبن",
    kind: "list",
    template: "milk",
    is_active: true,
    sort: 0,
    pick: { min: 1, max: 1 },
    stock: { effect: "replace", category_id: "icat_milk" },
    options: [
      { id: "opt_whole", name: "Whole", name_ar: "كامل الدسم", price: 0, is_active: true, staff_default: true, pours_ingredient_id: "ing_milk", recipe: [] },
      { id: "opt_oat", name: "Oat", name_ar: "شوفان", price: 1500, is_active: true, staff_default: false, pours_ingredient_id: "ing_oatmilk", recipe: [] },
    ],
    used_on: [{ item_id: "mi_latte", sort: 0, offers_all: true, offered_option_ids: [], sizes: [], item_name: "Latte", item_name_ar: "لاتيه", category_id: "cat_hot", size_labels: ["Regular", "Large"] }],
    branches: [],
    prices: [],
    facts: { sold: true, till_type: "milk_type", legacy_private: false },
  },
  {
    id: "ch_sugar",
    revision: stamp(),
    name: "Sugar",
    name_ar: "سكر",
    kind: "amount",
    template: "sugar",
    is_active: true,
    sort: 1,
    amount: {
      ...emptyAmount(),
      max: 4,
      step: 0.5,
      start: 0,
      unit: "tsp",
      unit_ar: "معلقة",
      if_untouched: "sell_none",
      stops: [
        { label: "Sada", label_ar: "سادة", amount: 0 },
        { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
      ],
      unit_option_id: "opt_sugar",
    },
    stock: { effect: "none" },
    options: [],
    used_on: [],
    branches: [],
    prices: [],
    facts: { sold: false, legacy_private: false },
  },
];

let docs: ChoiceDoc[] = seed();

/** Back to the seeded state (tests). */
export const resetMockChoices = () => {
  // The clock first: seeding stamps revisions, and a save must never stamp one the seed already used.
  clock = 1;
  docs = seed();
  mockChoices.off = false;
};

const refuse = (status: number, code: string, error: string, vars?: unknown) =>
  HttpResponse.json({ code, error, ...(vars ? { vars } : {}) }, { status });

/** A small stand-in for madar_catalog::choice::check: enough to drive the editor. */
const problemsOf = (d: ChoiceDoc): Problem[] => {
  const out: Problem[] = [];
  if (!d.name.trim()) out.push({ step: "kind", field: "name", code: "name_required", blocking: true });
  if (d.kind === "list") {
    if (d.options.length === 0) out.push({ step: "options", field: "options", code: "options_empty", blocking: true });
    d.options.forEach((o, i) => {
      if (!o.name.trim()) out.push({ step: "options", field: `options[${i}].name`, code: "option_name_required", blocking: true });
    });
  } else if (d.amount && !(d.amount.max > d.amount.min)) {
    out.push({ step: "amount", field: "amount.max", code: "amount_range_invalid", blocking: true });
  }
  return out;
};

const sheet = (d: ChoiceDoc, title: string): ChoicePreview["sheets"]["till"] => {
  if (d.kind === "amount" && d.amount) {
    const a = d.amount;
    return {
      title,
      caption: "amount_dial",
      required: false,
      rows: a.stops.map((s) => ({ label: s.label, amount: s.amount })),
      dial: { min: a.min, max: a.max, step: a.step, start: a.start, unit: a.unit ?? null, stops: a.stops },
    };
  }
  const pick = d.pick ?? { min: 0, max: null };
  const caption = pick.min === 1 && pick.max === 1 ? "pick_exactly_one" : pick.min === 0 && pick.max === 1 ? "pick_one_at_most" : pick.min === 0 && pick.max == null ? "pick_any" : pick.max == null ? "pick_at_least" : "pick_between";
  return {
    title,
    caption,
    min: pick.min,
    max: pick.max ?? null,
    required: pick.min >= 1,
    rows: d.options.filter((o) => o.is_active).map((o) => ({ option_id: o.id, label: o.name, price: o.price })),
  };
};

const previewOf = (d: ChoiceDoc): ChoicePreview => ({
  sheets: {
    till: sheet(d, d.name || "…"),
    storefront: sheet(d, d.name || "…"),
    receipt_lines:
      d.kind === "amount" && d.amount
        ? [`${d.name}: ${d.amount.start} ${d.amount.unit ?? ""}`.trim()]
        : d.options.filter((o) => o.is_active).slice(0, 3).map((o) => `${o.name}${o.price ? ` +${(o.price / 100).toFixed(2)}` : ""}`),
  },
  problems: problemsOf(d),
  stock_sample: [],
});

const summaryOf = (d: ChoiceDoc): ChoiceSummary => ({
  id: d.id as string,
  name: d.name,
  name_ar: d.name_ar ?? null,
  kind: d.kind,
  template: d.template ?? null,
  owner_item_id: d.owner_item_id ?? null,
  is_active: d.is_active,
  effect: d.stock.effect,
  option_count: d.options.length,
  used_on_count: d.used_on.length,
  sold: d.facts?.sold ?? false,
  legacy_private: d.facts?.legacy_private ?? false,
  till_type: d.facts?.till_type ?? null,
});

const templates = (itemId: string | null): TemplateOffer[] => {
  const withDrink = (d: ChoiceDoc): ChoiceDoc =>
    itemId ? { ...d, used_on: [{ item_id: itemId, sort: 0, offers_all: true, offered_option_ids: [], sizes: [] }] } : d;
  const blank = (key: ChoiceDoc["template"], name: string, name_ar: string, over: Partial<ChoiceDoc>): ChoiceDoc =>
    withDrink({ name, name_ar, kind: "list", template: key, is_active: true, sort: 0, stock: { effect: "none" }, options: [], used_on: [], branches: [], prices: [], ...over });
  return [
    {
      key: "milk",
      kind: "list",
      fits: true,
      doc: blank("milk", "Milk", "اللبن", {
        pick: { min: 1, max: 1 },
        stock: { effect: "replace", category_id: "icat_milk" },
        options: [
          { id: crypto.randomUUID(), name: "Whole Milk", name_ar: "حليب كامل الدسم", price: 0, is_active: true, staff_default: false, pours_ingredient_id: "ing_milk", recipe: [] },
          { id: crypto.randomUUID(), name: "Oat Milk", name_ar: "حليب الشوفان", price: 0, is_active: true, staff_default: false, pours_ingredient_id: "ing_oatmilk", recipe: [] },
        ],
      }),
    },
    { key: "beans", kind: "list", fits: false, reason: "drink_has_no_beans" },
    {
      key: "extras",
      kind: "list",
      fits: true,
      doc: blank("extras", "Extras", "إضافات", { pick: { min: 0, max: null }, stock: { effect: "recipe" }, options: [] }),
    },
    {
      key: "sugar",
      kind: "amount",
      fits: true,
      doc: withDrink({
        name: "Sugar",
        name_ar: "سكر",
        kind: "amount",
        template: "sugar",
        is_active: true,
        sort: 0,
        amount: {
          ...emptyAmount(),
          max: 4,
          step: 0.5,
          start: 0,
          unit: "tsp",
          unit_ar: "معلقة",
          if_untouched: "sell_none",
          stops: [
            { label: "Sada", label_ar: "سادة", amount: 0 },
            { label: "Ala el-riha", label_ar: "ع الريحة", amount: 0.5 },
            { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
            { label: "Ziyada", label_ar: "زيادة", amount: 2 },
          ],
        },
        stock: { effect: "none" },
        options: [],
        used_on: [],
        branches: [],
        prices: [],
      }),
    },
    { key: "espresso", kind: "amount", fits: false, reason: "no_bean_category" },
  ];
};

export const choiceHandlers = [
  http.get("*/choice-templates", ({ request }) => {
    if (mockChoices.off) return HttpResponse.json({ error: "Not found" }, { status: 404 });
    return HttpResponse.json(templates(new URL(request.url).searchParams.get("item_id")));
  }),
  http.get("*/choices", () => HttpResponse.json(docs.map(summaryOf))),
  http.post("*/choices/preview", async ({ request }) => HttpResponse.json(previewOf((await request.json()) as ChoiceDoc))),
  http.get("*/choices/:id", ({ params }) => {
    const d = docs.find((x) => x.id === String(params.id));
    return d ? HttpResponse.json(d) : refuse(404, "NOT_FOUND", "Not found: Choice not found");
  }),
  http.post("*/choices", async ({ request }) => {
    const body = (await request.json()) as ChoiceDoc;
    const problems = problemsOf(body).filter((p) => p.blocking);
    if (problems.length) return refuse(422, "CHOICE_INVALID", "The choice needs fixing", { problems });
    const saved: ChoiceDoc = { ...body, id: crypto.randomUUID(), revision: stamp(), facts: { sold: false, legacy_private: false } };
    docs.push(saved);
    return HttpResponse.json(saved, { status: 201 });
  }),
  http.put("*/choices/:id", async ({ params, request }) => {
    const at = docs.findIndex((x) => x.id === String(params.id));
    if (at < 0) return refuse(404, "NOT_FOUND", "Not found: Choice not found");
    const body = (await request.json()) as ChoiceDoc;
    if (body.revision && body.revision !== docs[at].revision) return refuse(409, "CHOICE_CHANGED", "Someone saved this choice meanwhile");
    const problems = problemsOf(body).filter((p) => p.blocking);
    if (problems.length) return refuse(422, "CHOICE_INVALID", "The choice needs fixing", { problems });
    docs[at] = { ...body, id: docs[at].id, revision: stamp(), facts: docs[at].facts };
    return HttpResponse.json(docs[at]);
  }),
  http.delete("*/choices/:id", ({ params }) => {
    docs = docs.filter((x) => x.id !== String(params.id));
    return new HttpResponse(null, { status: 204 });
  }),
];
