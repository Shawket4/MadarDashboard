/**
 * The item sheet's dose dial (online ordering and the table page share the sheet).
 *
 * A dose group reaches the storefront twice: in the item's pricing view, as a
 * group with an `amount` in TICKS, and in its ordinary modifier groups. The
 * sheet shows the dial under the sizes and never the group as a tick list.
 *
 * The price rule here is the NEW shared one, stood in for at `rules`: the dose
 * option is picked with its ticks as the quantity, and comes back as ONE
 * priced option (`quantity: 1`, `unit_price` the whole dose's charge,
 * `dose: {ticks, decimals}`), or not at all at zero. The package vendored
 * today does not know doses; the last tests pin what the sheet does with it.
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeliveryAddonOption } from "@/data/api/generated/models/deliveryAddonOption";
import type { DeliveryMenuItem } from "@/data/api/generated/models/deliveryMenuItem";
import type { DeliveryOptionPricing } from "@/data/api/generated/models/deliveryOptionPricing";
import { rules, type CatalogView, type PricedOptions, type Selection } from "@/lib/rules";
import type { CartLine } from "../types";

// The sheet is a drawer that captures the pointer; jsdom has no pointer capture.
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};

const i18n = (await import("@/i18n")).default;
const { ItemCustomizer } = await import("./item-customizer");
const { summarizeLine } = await import("./cart-lines");
const { lineUnitPrice, toCartLineInput } = await import("../utils");

/** Per gram, in piastres. */
const COFFEE_PRICE = 200;
const AMOUNT = {
  min: 0,
  max: 220,
  step: 5,
  default: 180,
  by_size: [
    { label: "Small", amount: 140 },
    { label: "Large", amount: 205 },
  ],
  unit: "g",
  decimals: 1,
};

const CATALOG: DeliveryAddonOption[] = [
  { addon_item_id: "coffee", name: "Coffee", name_translations: { ar: "قهوة" }, price: COFFEE_PRICE, type: "coffee_dose", is_available: true },
  { addon_item_id: "shot", name: "Extra shot", name_translations: {}, price: 1000, type: "extra", is_available: true },
];
const OPTION_PRICING: DeliveryOptionPricing[] = [
  { view: { id: "coffee", name: "Coffee", kind: "coffee_dose", price: COFFEE_PRICE } },
  { view: { id: "shot", name: "Extra shot", kind: "extra", price: 1000 } },
];

const modGroup = (id: string, name: string, ar: string, options: { option_id: string; name: string; price: number; name_translations?: unknown }[]) => ({
  group_id: id,
  name,
  name_translations: { ar },
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  addon_type: "extra",
  options: options.map((o) => ({ name_translations: {}, ...o })),
});

const latte = (over: Partial<DeliveryMenuItem> = {}, amount: Record<string, unknown> | null = AMOUNT): DeliveryMenuItem =>
  ({
    id: "latte",
    kind: "item",
    name: "Latte",
    name_translations: {},
    description: null,
    category_id: "c-1",
    price: 3500,
    sizes: [
      { label: "Small", price: 3000 },
      { label: "Large", price: 4000 },
    ],
    optionals: [],
    allowed_addon_ids: [],
    // The dose group arrives here too, as if it were an ordinary add-on group.
    modifier_groups: [
      modGroup("g-dose", "Coffee dose", "جرعة القهوة", [{ option_id: "coffee", name: "Coffee", price: COFFEE_PRICE, name_translations: { ar: "قهوة" } }]),
      modGroup("g-extras", "Extras", "إضافات", [{ option_id: "shot", name: "Extra shot", price: 1000 }]),
    ],
    pricing: {
      id: "latte",
      branch_price: 3500,
      sizes: [
        { label: "Small", price: 3000, is_active: true },
        { label: "Large", price: 4000, is_active: true },
      ],
      groups: [
        { id: "g-dose", effect: "adds", ...(amount ? { amount } : {}), options: [{ id: "coffee", price: COFFEE_PRICE, is_active: true }] },
        { id: "g-extras", effect: "adds", options: [{ id: "shot", price: 1000, is_active: true }] },
      ],
    },
    ...over,
  }) as DeliveryMenuItem;

/** What the price rule was asked, last. */
let asked: Selection | null = null;
/** `false` stands in for the package vendored today, which prices a pick as quantity × price and names no dose. */
let knowsDoses = true;

beforeEach(async () => {
  asked = null;
  knowsDoses = true;
  await i18n.changeLanguage("en");
  vi.spyOn(rules, "option_charge").mockImplementation((_view, _size, id) => (id === "shot" ? 1000 : null));
  vi.spyOn(rules, "price_options").mockImplementation((_view: CatalogView, selection: Selection): PricedOptions => {
    asked = selection;
    const plain = { is_swap: false, is_base: false, has_lines: false };
    const options = (selection.options ?? []).flatMap((p) => {
      const quantity = p.quantity ?? 1;
      if (p.id !== "coffee") return [{ id: p.id, quantity, unit_price: 1000, ...plain }];
      if (!knowsDoses) return [{ id: p.id, quantity, unit_price: COFFEE_PRICE, ...plain }];
      // The shared rule's `dose::charge`: price × ticks ÷ 10^decimals, half up.
      return quantity > 0
        ? [{ id: p.id, quantity: 1, unit_price: Math.floor((COFFEE_PRICE * quantity + 5) / 10), ...plain, dose: { ticks: quantity, decimals: 1 } }]
        : [];
    });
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
const open = (item: DeliveryMenuItem = latte(), editing: CartLine | null = null) => {
  onConfirm.mockReset();
  return render(
    <ItemCustomizer item={item} addons={CATALOG} optionPricing={OPTION_PRICING} editing={editing} open onOpenChange={() => {}} onConfirm={onConfirm} />,
  );
};
const dial = () => screen.getByRole("spinbutton", { name: "Coffee dose" });
const more = () => screen.getByRole("button", { name: "More Coffee dose" });
const less = () => screen.getByRole("button", { name: "Less Coffee dose" });
const add = () => fireEvent.click(screen.getByRole("button", { name: /^(Add|Update) ·/ }));
const confirmed = (): CartLine => onConfirm.mock.calls[0][0];
const doseOf = (line: CartLine) => line.addons.find((a) => a.addon_item_id === "coffee");

describe("the dose dial in the item sheet", () => {
  it("stands under the sizes, named by its group, at the first size's amount", () => {
    open();
    expect(dial()).toHaveAttribute("aria-valuenow", "14");
    expect(dial()).toHaveAttribute("aria-valuemin", "0");
    expect(dial()).toHaveAttribute("aria-valuemax", "22");
    expect(dial()).toHaveAttribute("aria-valuetext", "14.0 g");
    expect(dial()).toHaveTextContent("14.0");
    const size = screen.getByRole("button", { name: /Small/ });
    expect(size.compareDocumentPosition(dial()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const extras = screen.getByText("Extra shot");
    expect(dial().compareDocumentPosition(extras) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("is never also an add-on to tick: the dose group is the dial alone", () => {
    open();
    // The group's name is the dial's heading; its option is not a row.
    expect(screen.getAllByText("Coffee dose")).toHaveLength(1);
    expect(screen.queryByText("Coffee")).toBeNull();
    expect(screen.getByText("Extra shot")).toBeInTheDocument();
  });

  it("follows the size until the customer dials, then stays where it was put", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: /Large/ }));
    expect(dial()).toHaveAttribute("aria-valuetext", "20.5 g");
    fireEvent.click(screen.getByRole("button", { name: /Small/ }));
    expect(dial()).toHaveAttribute("aria-valuetext", "14.0 g");
    fireEvent.click(more());
    expect(dial()).toHaveAttribute("aria-valuetext", "14.5 g");
    fireEvent.click(screen.getByRole("button", { name: /Large/ }));
    expect(dial()).toHaveAttribute("aria-valuetext", "14.5 g");
  });

  it("moves in the rule's step and cannot leave the range", () => {
    open();
    fireEvent.click(less());
    expect(dial()).toHaveAttribute("aria-valuetext", "13.5 g");
    fireEvent.keyDown(dial(), { key: "End" });
    expect(dial()).toHaveAttribute("aria-valuetext", "22.0 g");
    expect(more()).toBeDisabled();
    fireEvent.keyDown(dial(), { key: "ArrowUp" });
    expect(dial()).toHaveAttribute("aria-valuetext", "22.0 g");
    fireEvent.keyDown(dial(), { key: "ArrowDown" });
    expect(dial()).toHaveAttribute("aria-valuetext", "21.5 g");
    fireEvent.keyDown(dial(), { key: "PageDown" });
    expect(dial()).toHaveAttribute("aria-valuetext", "19.0 g");
    fireEvent.keyDown(dial(), { key: "PageUp" });
    expect(dial()).toHaveAttribute("aria-valuetext", "21.5 g");
    fireEvent.keyDown(dial(), { key: "Home" });
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 g");
    expect(less()).toBeDisabled();
    fireEvent.click(less());
    expect(dial()).toHaveAttribute("aria-valuetext", "0.0 g");
  });

  it("a dial never touched still sends the amount it shows", () => {
    open();
    add();
    const line = confirmed();
    expect(toCartLineInput(line).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 14 }]);
    expect(doseOf(line)).toMatchObject({ quantity: 1, dose: { ticks: 140, decimals: 1, unit: "g" } });
  });

  it("asks the price rule with the dose in ticks, and takes its one priced line as the charge", () => {
    open();
    fireEvent.click(more());
    fireEvent.click(screen.getByText("Extra shot"));
    // The rule is asked about the line on screen: ticks as the dose option's quantity.
    expect(asked).toEqual({ size_label: "Small", options: [{ id: "shot", quantity: 1 }, { id: "coffee", quantity: 145 }] });
    // 14.5 g at 2.00 a gram is 29.00: the rule's figure, on the dial and in the total.
    expect(within(screen.getByRole("group", { name: "Coffee dose" })).getByText(/^\+.*29\.00/)).toBeInTheDocument();
    add();
    const line = confirmed();
    expect(doseOf(line)).toMatchObject({ quantity: 1, price: 2900, name: "Coffee" });
    expect(lineUnitPrice(line)).toBe(3000 + 1000 + 2900);
    expect(toCartLineInput(line).addons).toEqual([
      { addon_item_id: "shot", quantity: 1 },
      { addon_item_id: "coffee", quantity: 1, amount: 14.5, amount_asked: true },
    ]);
  });

  it("reads in the basket as the server records it: the option, the amount, the unit", () => {
    open();
    fireEvent.click(more());
    add();
    expect(summarizeLine(confirmed(), "en")).toBe("Small · Coffee 14.5 g");
    expect(summarizeLine(confirmed(), "ar")).toBe("Small · قهوة 14.5 g");
  });

  it("none is an answer: zero is sent as zero, charged nothing, and not listed", () => {
    open();
    fireEvent.keyDown(dial(), { key: "Home" });
    expect(asked?.options).toEqual([{ id: "coffee", quantity: 0 }]);
    add();
    const line = confirmed();
    expect(toCartLineInput(line).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 0, amount_asked: true }]);
    expect(lineUnitPrice(line)).toBe(3000);
    expect(summarizeLine(line, "en")).toBe("Small");
  });

  it("a rule whose least is above zero cannot be dialled to none", () => {
    open(latte({}, { ...AMOUNT, min: 70 }));
    fireEvent.keyDown(dial(), { key: "Home" });
    expect(dial()).toHaveAttribute("aria-valuetext", "7.0 g");
    add();
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 7, amount_asked: true }]);
  });

  it("a whole-number dose reads without a decimal", () => {
    open(latte({}, { min: 0, max: 20, step: 1, default: 18, unit: "g", decimals: 0 }));
    expect(dial()).toHaveAttribute("aria-valuetext", "18 g");
    expect(dial()).toHaveTextContent("18");
    expect(dial()).not.toHaveTextContent("18.0");
    add();
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 18 }]);
  });

  it("editing a line opens the dial where it was left, whatever the size starts at", () => {
    open();
    fireEvent.keyDown(dial(), { key: "ArrowUp" });
    fireEvent.keyDown(dial(), { key: "ArrowUp" });
    add();
    const line = confirmed();
    cleanup();
    open(latte(), line);
    expect(dial()).toHaveAttribute("aria-valuetext", "15.0 g");
    fireEvent.click(screen.getByRole("button", { name: /Large/ }));
    expect(dial()).toHaveAttribute("aria-valuetext", "15.0 g");
    add();
    expect(confirmed().uid).toBe(line.uid);
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 15, amount_asked: true }]);
  });

  it("editing a line whose dial was never touched: it follows the size again, and is still not marked asked", () => {
    open();
    add();
    const line = confirmed();
    expect(doseOf(line)?.dose?.asked).toBeUndefined();
    cleanup();
    open(latte(), line);
    expect(dial()).toHaveAttribute("aria-valuetext", "14.0 g");
    // Untouched, the dial starts where the new size does.
    fireEvent.click(screen.getByRole("button", { name: /Large/ }));
    expect(dial()).toHaveAttribute("aria-valuetext", "20.5 g");
    add();
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 20.5 }]);
  });

  it("a line kept from before the marker: dialled off its start, it opens where it was left and is then marked", () => {
    open();
    add();
    const kept = confirmed();
    // As a basket saved by the storefront before `amount_asked`: a dialled dose with no marker.
    const legacy: CartLine = {
      ...kept,
      addons: kept.addons.map((a) => (a.dose ? { ...a, dose: { ticks: 160, decimals: 1, unit: "g" } } : a)),
    };
    expect(toCartLineInput(legacy).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 16 }]);
    cleanup();
    open(latte(), legacy);
    expect(dial()).toHaveAttribute("aria-valuetext", "16.0 g");
    add();
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 16, amount_asked: true }]);
  });

  it("a kept line whose dose no longer fits the rule is held to it", () => {
    open();
    fireEvent.keyDown(dial(), { key: "End" });
    add();
    const line = confirmed();
    cleanup();
    open(latte({}, { ...AMOUNT, max: 180 }), line);
    expect(dial()).toHaveAttribute("aria-valuetext", "18.0 g");
  });

  it("an item with no dose group has no dial, and its groups are all there", () => {
    open(latte({}, null));
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.getByText("Coffee dose")).toBeInTheDocument();
    expect(screen.getByText("Coffee")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coffee"));
    add();
    expect(toCartLineInput(confirmed()).addons).toEqual([{ addon_item_id: "coffee", quantity: 1 }]);
  });

  it("reads in Arabic, the figures staying left to right", async () => {
    await i18n.changeLanguage("ar");
    open();
    const ar = screen.getByRole("spinbutton", { name: "جرعة القهوة" });
    expect(ar).toHaveAttribute("aria-valuetext", "14.0 g");
    expect(within(ar).getByText("14.0")).toHaveAttribute("dir", "ltr");
    fireEvent.click(screen.getByRole("button", { name: "زيادة جرعة القهوة" }));
    expect(ar).toHaveAttribute("aria-valuetext", "14.5 g");
    expect(screen.getByRole("button", { name: "تقليل جرعة القهوة" })).toBeEnabled();
  });
});

describe("with a rules package that does not know doses (the one vendored today)", () => {
  it("shows and keeps no charge for the dose rather than a wrong one; the amount is still sent", () => {
    knowsDoses = false;
    open();
    expect(within(screen.getByRole("group", { name: "Coffee dose" })).queryByText(/^\+/)).toBeNull();
    add();
    const line = confirmed();
    expect(doseOf(line)?.price).toBeUndefined();
    expect(lineUnitPrice(line)).toBe(3000);
    expect(toCartLineInput(line).addons).toEqual([{ addon_item_id: "coffee", quantity: 1, amount: 14 }]);
  });
});

describe("holding the dial's buttons", () => {
  afterEach(() => vi.useRealTimers());

  it("a held press keeps stepping, stops at the end of the range, and its release adds no step", () => {
    vi.useFakeTimers();
    open();
    const plus = more();
    fireEvent.pointerDown(plus, { button: 0 });
    act(() => void vi.advanceTimersByTime(400 + 90 * 3));
    expect(dial()).toHaveAttribute("aria-valuetext", "16.0 g");
    fireEvent.pointerUp(plus);
    fireEvent.click(plus);
    expect(dial()).toHaveAttribute("aria-valuetext", "16.0 g");
    // Released: nothing more moves, and the next tap is one step again.
    act(() => void vi.advanceTimersByTime(2000));
    expect(dial()).toHaveAttribute("aria-valuetext", "16.0 g");
    fireEvent.click(plus);
    expect(dial()).toHaveAttribute("aria-valuetext", "16.5 g");

    fireEvent.pointerDown(plus, { button: 0 });
    act(() => void vi.advanceTimersByTime(60_000));
    expect(dial()).toHaveAttribute("aria-valuetext", "22.0 g");
    fireEvent.pointerUp(plus);
  });
});
