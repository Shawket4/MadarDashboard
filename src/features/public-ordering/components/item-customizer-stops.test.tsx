/**
 * The item sheet's named stops and an optional dose (P3: Sash Coffee's
 * Turkish-coffee sugar). Online ordering and the table page share the sheet.
 *
 * The menu's pricing view carries the dose's `optional` and its `stops`
 * (resolved by the server for this branch and drink). Pinned here: the stops
 * are chips that jump the dial and the dial still dials any amount between;
 * a stop above the size's ceiling is not offered; an OPTIONAL dose starts
 * untouched ("Not set"): no amount is sent and no line is shown until a chip
 * or the dial sets it, and "Clear" goes back; an asked-for zero (Sada) IS
 * sent; the basket reads as the sale records it ("Sugar: Mazboot (1 tsp)").
 * Every dose the customer dialled (a chip, the dial, + or −) is sent with
 * `amount_asked: true`, zero included; an untouched one never is. While an
 * optional dose is unset, − (and +) work: a first press against an end sets
 * it there. A dose that is not optional behaves exactly as before. With the
 * unit's Arabic word (`unit_ar`), the Arabic sheet and basket read it ("1 معلقة").
 */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeliveryAddonOption } from "@/data/api/generated/models/deliveryAddonOption";
import type { DeliveryMenuItem } from "@/data/api/generated/models/deliveryMenuItem";
import type { DeliveryOptionPricing } from "@/data/api/generated/models/deliveryOptionPricing";
import { rules, type CatalogView, type PricedOptions, type Selection } from "@/lib/rules";
import type { CartLine } from "../types";

Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};

const i18n = (await import("@/i18n")).default;
const { ItemCustomizer } = await import("./item-customizer");
const { summarizeLine } = await import("./cart-lines");
const { toCartLineInput } = await import("../utils");

/** The standard sugar levels on a 0 to 4 tsp dial in halves (ticks: × 10). */
const STOPS = [
  { label: "Sada", label_ar: "سادة", amount: 0 },
  { label: "Ala el-riha", label_ar: "ع الريحة", amount: 5 },
  { label: "Mazboot", label_ar: "مظبوط", amount: 10 },
  { label: "Ziyada", label_ar: "زيادة", amount: 20 },
];
const SUGAR = { min: 0, max: 40, step: 5, default: 0, unit: "tsp", decimals: 1, optional: true, stops: STOPS };

const CATALOG: DeliveryAddonOption[] = [
  { addon_item_id: "sugar", name: "Sugar", name_translations: { ar: "سكر" }, price: 0, type: "extra", is_available: true },
];
const OPTION_PRICING: DeliveryOptionPricing[] = [{ view: { id: "sugar", name: "Sugar", kind: "extra", price: 0 } }];

const turkish = (amount: Record<string, unknown> = SUGAR): DeliveryMenuItem =>
  ({
    id: "turkish",
    kind: "item",
    name: "Turkish coffee",
    name_translations: { ar: "قهوة تركي" },
    description: null,
    category_id: "c-1",
    price: 3000,
    sizes: [
      { label: "Single", price: 3000 },
      { label: "Double", price: 4500 },
    ],
    optionals: [],
    allowed_addon_ids: [],
    modifier_groups: [
      {
        group_id: "g-sugar",
        name: "Sugar",
        name_translations: { ar: "السكر" },
        selection_type: "multi",
        min_selections: 0,
        max_selections: null,
        is_required: false,
        addon_type: "extra",
        options: [{ option_id: "sugar", name: "Sugar", price: 0, name_translations: { ar: "سكر" } }],
      },
    ],
    pricing: {
      id: "turkish",
      branch_price: 3000,
      sizes: [
        { label: "Single", price: 3000, is_active: true },
        { label: "Double", price: 4500, is_active: true },
      ],
      groups: [{ id: "g-sugar", effect: "adds", amount, options: [{ id: "sugar", price: 0, is_active: true }] }],
    },
  }) as DeliveryMenuItem;

let asked: Selection | null = null;
beforeEach(async () => {
  asked = null;
  await i18n.changeLanguage("en");
  vi.spyOn(rules, "option_charge").mockReturnValue(null);
  vi.spyOn(rules, "price_options").mockImplementation((_view: CatalogView, selection: Selection): PricedOptions => {
    asked = selection;
    const options = (selection.options ?? []).map((p) => ({
      id: p.id,
      quantity: 1,
      unit_price: 0,
      is_swap: false,
      is_base: false,
      has_lines: false,
      dose: { ticks: p.quantity ?? 0, decimals: 1 },
    }));
    return { options, optionals: [], option_total: 0, optional_total: 0 } as unknown as PricedOptions;
  });
});
afterEach(async () => {
  // Unmount first: a language switch under a mounted tree re-renders it outside act.
  cleanup();
  vi.restoreAllMocks();
  await i18n.changeLanguage("en");
});

const onConfirm = vi.fn();
const open = (item: DeliveryMenuItem = turkish(), editing: CartLine | null = null) => {
  onConfirm.mockReset();
  return render(
    <ItemCustomizer item={item} addons={CATALOG} optionPricing={OPTION_PRICING} editing={editing} open onOpenChange={() => {}} onConfirm={onConfirm} />,
  );
};
const dial = () => screen.getByRole("spinbutton", { name: "Sugar" });
const chips = () => screen.getByRole("group", { name: "Sugar levels" });
const chip = (name: RegExp) => within(chips()).getByRole("button", { name });
const add = () => fireEvent.click(screen.getByRole("button", { name: /^(Add|Update) ·/ }));
const confirmed = (): CartLine => onConfirm.mock.calls[0][0];
const sent = () => toCartLineInput(confirmed()).addons;

describe("an optional dose with named stops (Turkish-coffee sugar)", () => {
  it("starts untouched: Not set, nothing priced, nothing sent, no line", () => {
    open();
    expect(dial()).toHaveAttribute("aria-valuetext", "Not set");
    expect(dial()).not.toHaveAttribute("aria-valuenow");
    expect(dial()).toHaveTextContent("Not set");
    expect(asked?.options).toEqual([]);
    for (const c of within(chips()).getAllByRole("button")) expect(c).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    add();
    expect(sent()).toEqual([]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single");
  });

  it("the stops are chips that jump the dial; the line reads as the sale records it", () => {
    open();
    fireEvent.click(chip(/Mazboot/));
    expect(dial()).toHaveAttribute("aria-valuetext", "1.0 tsp, Mazboot");
    expect(chip(/Mazboot/)).toHaveAttribute("aria-pressed", "true");
    expect(asked?.options).toEqual([{ id: "sugar", quantity: 10 }]);
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 1, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: Mazboot (1 tsp)");
  });

  it("Sada (no sugar) is an answer: zero is sent and is a line", () => {
    open();
    fireEvent.click(chip(/Sada/));
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 tsp, Sada");
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: Sada (0 tsp)");
  });

  it("the dial still dials any amount in range; off a stop the line is the amount alone", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "More Sugar" }));
    expect(dial()).toHaveAttribute("aria-valuetext", "0.5 tsp, Ala el-riha");
    fireEvent.click(chip(/Mazboot/));
    fireEvent.click(screen.getByRole("button", { name: "More Sugar" }));
    expect(dial()).toHaveAttribute("aria-valuetext", "1.5 tsp");
    // Off a stop: no chip is lit (Clear is there, the dose being set).
    expect(within(chips()).queryAllByRole("button", { pressed: true })).toHaveLength(0);
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 1.5, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: 1.5 tsp");
  });

  it("+ and − say it was asked for too, and so does the keyboard", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "More Sugar" }));
    fireEvent.click(screen.getByRole("button", { name: "Less Sugar" }));
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 tsp, Sada");
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true }]);
    cleanup();
    open();
    fireEvent.keyDown(dial(), { key: "ArrowUp" });
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0.5, amount_asked: true }]);
  });

  it("editing a dialled line keeps it asked for, without touching it again", () => {
    open();
    fireEvent.click(chip(/Sada/));
    add();
    const line = confirmed();
    cleanup();
    open(turkish(), line);
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 tsp, Sada");
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true }]);
  });

  it("Clear goes back to untouched", () => {
    open();
    fireEvent.click(chip(/Ziyada/));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(dial()).toHaveAttribute("aria-valuetext", "Not set");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    add();
    expect(sent()).toEqual([]);
  });

  it("a stop above the size's ceiling is not offered, and the dial stops at the ceiling", () => {
    open(turkish({ ...SUGAR, by_size: [{ label: "Single", amount: 0, max: 10 }] }));
    expect(within(chips()).queryByRole("button", { name: /Ziyada/ })).toBeNull();
    expect(chip(/Mazboot/)).toBeInTheDocument();
    expect(dial()).toHaveAttribute("aria-valuemax", "1");
    fireEvent.keyDown(dial(), { key: "End" });
    expect(dial()).toHaveAttribute("aria-valuetext", "1.0 tsp, Mazboot");
    // The double has no ceiling of its own: every stop.
    fireEvent.click(screen.getByRole("button", { name: /Double/ }));
    expect(chip(/Ziyada/)).toBeInTheDocument();
  });

  it("editing a line opens where it was left; a line with no sugar opens untouched", () => {
    open();
    fireEvent.click(chip(/Ziyada/));
    add();
    const withSugar = confirmed();
    cleanup();
    open(turkish(), withSugar);
    expect(dial()).toHaveAttribute("aria-valuetext", "2.0 tsp, Ziyada");
    cleanup();

    open();
    add();
    const without = confirmed();
    cleanup();
    open(turkish(), without);
    expect(dial()).toHaveAttribute("aria-valuetext", "Not set");
  });

  it("reads in Arabic: the stops by their Arabic names, the line too", async () => {
    await i18n.changeLanguage("ar");
    open();
    const ar = screen.getByRole("spinbutton", { name: "السكر" });
    expect(ar).toHaveAttribute("aria-valuetext", "غير محدد");
    const levels = screen.getByRole("group", { name: "مستويات السكر" });
    fireEvent.click(within(levels).getByRole("button", { name: /مظبوط/ }));
    expect(ar).toHaveAttribute("aria-valuetext", "1.0 tsp, مظبوط");
    expect(screen.getByRole("button", { name: "مسح" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^(أضف|تحديث) ·/ }));
    expect(summarizeLine(confirmed(), "ar")).toBe("Single · سكر: مظبوط (1 tsp)");
  });
});

describe("the unit's Arabic word (unit_ar)", () => {
  const withAr = { ...SUGAR, unit_ar: "معلقة" };

  it("the Arabic dial, chips, range and basket read it", async () => {
    await i18n.changeLanguage("ar");
    open(turkish(withAr));
    const ar = screen.getByRole("spinbutton", { name: "السكر" });
    const levels = screen.getByRole("group", { name: "مستويات السكر" });
    const mazboot = within(levels).getByRole("button", { name: /مظبوط/ });
    expect(mazboot).toHaveTextContent("1 معلقة");
    expect(within(mazboot).getByText("1 معلقة")).toHaveAttribute("dir", "auto");
    expect(screen.getByText("0.0–4.0 معلقة")).toBeInTheDocument();
    fireEvent.click(mazboot);
    expect(ar).toHaveAttribute("aria-valuetext", "1.0 معلقة, مظبوط");
    expect(within(ar).getByText("معلقة")).toBeInTheDocument();
    expect(within(ar).queryByText("tsp")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^(أضف|تحديث) ·/ }));
    expect(summarizeLine(confirmed(), "ar")).toBe("Single · سكر: مظبوط (1 معلقة)");
    // What is sent is the amount (asked for): the words are the server's to write.
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 1, amount_asked: true }]);
    // The same line, read in English, reads the unit.
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: Mazboot (1 tsp)");
  });

  it("the English sheet reads the unit, as ever", () => {
    open(turkish(withAr));
    expect(within(chips()).getByRole("button", { name: /Mazboot/ })).toHaveTextContent("1 tsp");
    fireEvent.click(chip(/Mazboot/));
    expect(dial()).toHaveAttribute("aria-valuetext", "1.0 tsp, Mazboot");
    add();
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: Mazboot (1 tsp)");
  });

  it("without one, the Arabic sheet reads the unit", async () => {
    await i18n.changeLanguage("ar");
    open(turkish(SUGAR));
    const levels = screen.getByRole("group", { name: "مستويات السكر" });
    expect(within(levels).getByRole("button", { name: /مظبوط/ })).toHaveTextContent("1 tsp");
    expect(screen.getByText("0.0–4.0 tsp")).toBeInTheDocument();
  });
});

describe("a dose that is not optional, with named stops", () => {
  // Left out, as the server's JSON leaves it out (the wasm refuses an `undefined` bool).
  const { optional: _optional, ...notOptional } = SUGAR;
  const plain = { ...notOptional, default: 10 };

  it("opens at its start, as before, and sends it untouched; the chips still jump it", () => {
    open(turkish(plain));
    expect(dial()).toHaveAttribute("aria-valuetext", "1.0 tsp, Mazboot");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    add();
    // Untouched: its start, not asked for.
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 1 }]);
    cleanup();
    open(turkish(plain));
    fireEvent.click(chip(/Ala el-riha/));
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0.5, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: Ala el-riha (0.5 tsp)");
  });

  it("its zero is still sent (so the start is not sold) and still no line, as before", () => {
    open(turkish(plain));
    fireEvent.click(chip(/Sada/));
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single");
  });
});

describe("a plain dose (no stops, not optional)", () => {
  it("has no chips at all", () => {
    open(turkish({ min: 0, max: 40, step: 5, default: 10, unit: "tsp", decimals: 1 }));
    expect(screen.queryByRole("group", { name: "Sugar levels" })).toBeNull();
    expect(dial()).toHaveAttribute("aria-valuetext", "1.0 tsp");
  });
});

describe("an optional dose with no stops: − while it is unset (N1)", () => {
  const bare = { min: 0, max: 40, step: 5, default: 0, unit: "tsp", decimals: 1, optional: true };
  const less = () => screen.getByRole("button", { name: "Less Sugar" });
  const more = () => screen.getByRole("button", { name: "More Sugar" });

  it("one press of − at the least amount sets it there: \"none\", said in one tap", () => {
    open(turkish(bare));
    expect(screen.queryByRole("group", { name: "Sugar levels" })).toBeNull();
    expect(dial()).toHaveAttribute("aria-valuetext", "Not set");
    expect(less()).toBeEnabled();
    fireEvent.click(less());
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 tsp");
    // Set at the least: now − has nowhere to go.
    expect(less()).toBeDisabled();
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 0, amount_asked: true }]);
    expect(summarizeLine(confirmed(), "en")).toBe("Single · Sugar: 0 tsp");
  });

  it("the same at the top: + sets a dose that opens at its most", () => {
    open(turkish({ ...bare, default: 40 }));
    expect(more()).toBeEnabled();
    fireEvent.click(more());
    expect(dial()).toHaveAttribute("aria-valuetext", "4.0 tsp");
    expect(more()).toBeDisabled();
    add();
    expect(sent()).toEqual([{ addon_item_id: "sugar", quantity: 1, amount: 4, amount_asked: true }]);
  });

  it("a dose that is not optional keeps − off at its least, as before", () => {
    const { optional: _optional, ...required } = bare;
    open(turkish(required));
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 tsp");
    expect(less()).toBeDisabled();
  });
});
