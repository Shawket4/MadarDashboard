import { describe, expect, it } from "vitest";

import { EMPTY_SELECTION, toPreviewBody, toPreviewDials, toggleOptional, togglePick, type PreviewGroup } from "./preview-model";

const milk: PreviewGroup = {
  id: "g-milk",
  name: "Milk",
  single: true,
  required: true,
  max: 1,
  options: [
    { id: "full", name: "Full Cream", price: 0 },
    { id: "oat", name: "Oat", price: 5500 },
  ],
};
const extras: PreviewGroup = {
  id: "g-extras",
  name: "Extras",
  single: false,
  required: false,
  max: null,
  options: [
    { id: "shot", name: "Extra Shot", price: 4000 },
    { id: "caramel", name: "Caramel", price: 3000 },
  ],
};
const groups = [milk, extras];
const defaults = { "g-milk": "full" };

describe("preview selection → request body", () => {
  it("applies recipe defaults to untouched groups", () => {
    expect(toPreviewBody(EMPTY_SELECTION, groups, defaults)).toEqual({
      option_ids: ["full"],
      quantity: 1,
      service_mode: "takeaway",
    });
  });

  it("replaces the pick in an exactly-1 group and keeps a required pick", () => {
    let sel = togglePick(EMPTY_SELECTION, milk, "oat", defaults);
    expect(toPreviewBody(sel, groups, defaults).option_ids).toEqual(["oat"]);
    sel = togglePick(sel, milk, "oat", defaults);
    expect(toPreviewBody(sel, groups, defaults).option_ids).toEqual(["oat"]);
  });

  it("toggles multi groups and includes item-private optional ids", () => {
    let sel = togglePick(EMPTY_SELECTION, extras, "shot", defaults);
    sel = togglePick(sel, extras, "caramel", defaults);
    sel = togglePick(sel, extras, "shot", defaults);
    sel = toggleOptional(sel, "brown-bread");
    sel = { ...sel, size: "Can", service: "dine_in", quantity: 2 };
    expect(toPreviewBody(sel, groups, defaults)).toEqual({
      size_label: "Can",
      option_ids: ["full", "caramel", "brown-bread"],
      quantity: 2,
      service_mode: "dine_in",
    });
  });

  it("respects max on multi groups", () => {
    const capped = { ...extras, max: 1 };
    let sel = togglePick(EMPTY_SELECTION, capped, "shot", {});
    sel = togglePick(sel, capped, "caramel", {});
    expect(toPreviewBody(sel, [capped], {}).option_ids).toEqual(["shot"]);
  });
});

describe("the dose in the preview", () => {
  const dose = {
    group_id: "g-dose",
    group_name: "Coffee dose",
    option_id: "coffee",
    option_name: "Coffee",
    rule: { min: 0, max: 30, step: 0.5, default: 7, decimals: 1, unit: "g" },
    by_size: { Single: 3.5 },
    max_by_size: { Single: 15 },
    doubles_up: false,
  } as never;
  const group = { id: "g-dose", name: "Coffee dose", single: true, required: false, max: 1, options: [{ id: "coffee", name: "Coffee", price: 0 }] };

  it("dials inside the size's own range and starts at the size's amount", () => {
    expect(toPreviewDials([dose], "Single")["g-dose"]).toMatchObject({ optionId: "coffee", min: 0, max: 15, start: 3.5, step: 0.5, places: 1, unit: "g", optional: false });
    // An optional dose says so (a server from before named stops sends no `optional`: not optional).
    const sugar = { ...(dose as { rule: object }), rule: { ...(dose as { rule: object }).rule, optional: true } } as never;
    expect(toPreviewDials([sugar], "Single")["g-dose"]).toMatchObject({ optional: true });
    expect(toPreviewDials([dose], "Double")["g-dose"]).toMatchObject({ max: 30, start: 7 });
    expect(toPreviewDials([dose], null)["g-dose"]).toMatchObject({ max: 30, start: 7 });
    expect(toPreviewDials([{ ...(dose as object), option_id: null } as never], "Single")).toEqual({});
  });

  it("sends a dialled dose with its amount, and nothing for one nobody touched", () => {
    const dials = toPreviewDials([dose], "Single");
    const untouched = toPreviewBody({ ...EMPTY_SELECTION, size: "Single" }, [group], {}, dials);
    expect(untouched.option_ids).toEqual([]);
    expect(untouched.doses).toBeUndefined();
    const dialled = toPreviewBody({ ...EMPTY_SELECTION, size: "Single", doses: { coffee: 12.5 } }, [group], {}, dials);
    expect(dialled.option_ids).toEqual([]);
    expect(dialled.doses).toEqual([{ option_id: "coffee", amount: 12.5 }]);
    // Carried over from a bigger size: held to this size's ceiling.
    expect(toPreviewBody({ ...EMPTY_SELECTION, size: "Single", doses: { coffee: 22 } }, [group], {}, dials).doses).toEqual([{ option_id: "coffee", amount: 15 }]);
  });
});
