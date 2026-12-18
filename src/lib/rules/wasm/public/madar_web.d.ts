/* tslint:disable */
/* eslint-disable */
/**
 * A branch's own levels on an amount choice.
 */
export interface BranchSetting {
    branch_id: string;
    stops: Level[];
}

/**
 * A category as the API sends it (`/categories`, the public menu): the
 * fields the rule reads. Other fields are ignored.
 * (In TypeScript: `OrderCategory`.)
 */
export interface OrderCategory {
    id: string;
    name: string;
    /**
     * `{ "ar": "…", … }`; missing or `null` is none.
     */
    name_translations?: Record<string, unknown> | null;
    /**
     * Missing or `null` is 0.
     */
    display_order?: number;
    /**
     * `false` is a category switched off: it keeps its position among the
     * categories ([`category_order`] does not read this), but its items
     * hold no place under it ([`item_order`]). Missing or `null` is on.
     */
    is_active?: boolean;
}

/**
 * A choice group attached to an item (`menu_item_modifier_groups` over an
 * active `modifier_groups` row), with the attachment's overrides resolved.
 */
export interface GroupView {
    id: string;
    /**
     * `COALESCE(min_override, min_selections)`.
     */
    min?: number;
    /**
     * `COALESCE(is_required_override, is_required)`.
     */
    is_required?: boolean;
    /**
     * `none` | `adds` | `swaps`.
     */
    effect?: string;
    /**
     * The legacy add-on type the group was made from (`milk_type`, …).
     */
    legacy_type?: string | null;
    /**
     * The attachment's allow-list; `None` offers every option.
     */
    included?: string[] | null;
    options?: GroupOption[];
    /**
     * Set when the group is a DOSE: its one option is sold in an amount the
     * teller dials (grams of coffee), not picked from a list. See
     * [`crate::dose`]. Absent for every ordinary group, and never serialized
     * then, so a view without one is byte-for-byte what it always was.
     */
    amount?: AmountView;
}

/**
 * A combined category as a till shows it.
 */
export interface CombinedShown {
    id: string;
    /**
     * Its name as the reader sees it.
     */
    name: string;
    /**
     * What it opens: never empty.
     */
    sections: CombinedSection[];
    picture: CombinedPicture;
}

/**
 * A combined category as the API sends it (`/combined-categories`, and the
 * list a till's `branch_settings` row carries). Other fields are ignored.
 */
export interface CombinedCategoryIn {
    id: string;
    name: string;
    /**
     * `{ "ar": "…", … }`; missing or `null` is none.
     */
    name_translations?: Record<string, unknown> | null;
    /**
     * Missing or `null`: the whole organisation's. Set: it exists at that
     * branch only.
     */
    branch_id?: string;
    /**
     * Missing or `null` is 0.
     */
    display_order?: number;
    /**
     * The member categories, in the manager's order.
     */
    category_ids?: string[];
    /**
     * The branches whose tills do not show this (an organisation's one only).
     */
    hidden_branch_ids?: string[];
    /**
     * The manager's pick from the catalogue of category pictures, if any.
     */
    image_catalog_key?: string;
}

/**
 * A combined category's picture.
 */
export interface CombinedPicture {
    source: CombinedPictureSource;
    /**
     * The catalogue kind to draw (`override_catalog`, `matched`).
     */
    catalog_key: string | undefined;
    /**
     * The member category whose picture this is (`category`).
     */
    category_id: string | undefined;
}

/**
 * A combo as a branch sells it.
 */
export interface ComboView {
    id: string;
    /**
     * P: the combo's `one_size` price, branch-effective.
     */
    price: number;
    is_active?: boolean;
    slots: SlotView[];
    /**
     * No window = always on sale.
     */
    windows?: Window[];
}

/**
 * A combo choice as the public menu offers it (the server's
 * `PublicComboChoice`): its surcharge and what each of its sizes adds over
 * the included one, which the server works out as [`quote`] does (0 at the
 * included size, the owner's price for a bigger one, else the difference,
 * floored at 0).
 */
export interface MenuChoice {
    surcharge: number;
    sizes: MenuSize[];
}

/**
 * A combo line: its price P per combo unit and its picks.
 */
export interface ComboShape {
    quantity: number;
    /**
     * P: the combo's own price.
     */
    price: Minor;
    picks: PickShape[];
}

/**
 * A dose group's rule: the range the amount may take, in whole steps, and
 * where it starts for each size.
 *
 * **Every number here is in TICKS**: the amount times `10^decimals`. A shop
 * that doses in whole grams has `decimals` 0 and a tick is a gram; one that
 * doses to a tenth has `decimals` 1 and 17.5 g is 175. Ticks keep the rule in
 * integers, where "inside the range" and "on the step" are exact.
 * [`crate::dose`] turns ticks into the number a person reads.
 */
export interface AmountView {
    /**
     * The least it may be. Zero means the dose may be left out altogether.
     */
    min?: number;
    max: number;
    /**
     * The amount moves in multiples of this, counted from `min`. At least 1.
     */
    step?: number;
    /**
     * What one unit is called on the till and the chit ("g"). Display only:
     * what one unit DEDUCTS is the option's own recipe.
     */
    unit?: string | null;
    /**
     * The unit's Arabic word ("معلقة"), where the shop gave one: an Arabic
     * line reads it in place of [`Self::unit`]; without one, [`Self::unit`]
     * is read in every language, as before.
     */
    unit_ar?: string;
    /**
     * Where the dial starts when the size names no amount of its own.
     */
    default?: number;
    /**
     * Where it starts for a size, by the size's label.
     */
    by_size?: SizeAmount[];
    /**
     * How many decimal places an amount has: 0 (whole) or 1 (to a tenth).
     */
    decimals?: number;
    /**
     * The dose is OPTIONAL (sugar in a Turkish coffee): a line that says
     * nothing about it sells NONE, not the default (the default is only
     * where the dial opens), and a line that dials an amount sells it, zero
     * included, so an asked-for "none" is on the chit. False for every dose
     * made before it existed: nothing said is the default, zero is no line.
     */
    optional?: boolean;
    /**
     * Named amounts on the dial ("Mazboot", 1 tsp), least first: chips that
     * jump the wheel, and the name a sold amount is written with. The
     * effective list for the branch and the item: the server resolves the
     * drink's own, else the branch's, else the group's; the till and the
     * storefront read it as it comes. Every stop is inside the range and on
     * the step ([`crate::dose::fits`]).
     */
    stops?: DoseStop[];
}

/**
 * A line as the till or the order payload states it.
 */
export interface Selection {
    size_label?: string | null;
    /**
     * The picked options (add-on items), in the order they were picked.
     */
    options?: Pick[];
    /**
     * The picked optional fields. A repeated id is charged again, as the
     * server does; the till never sends one twice.
     */
    optionals?: string[];
    /**
     * The line was ALREADY MADE: a sale rung offline and replayed now. A
     * dose it dialled stands as dialled, even where the shop's range has
     * since moved under it ([`crate::dose::apply`]); the drink was poured,
     * and holding the record to today's ceiling would only misstate it.
     * [`crate::dose::outside`] says which doses that was, for the owner's
     * review. Never set for a line being rung now.
     */
    as_dialled?: boolean;
}

/**
 * A line's options and optional fields, priced.
 */
export interface PricedOptions {
    /**
     * The options as charged: one of each swap family (the last pick), in
     * the order they were picked.
     */
    options: PricedOption[];
    optionals: PricedOptional[];
    /**
     * Σ option price × quantity, per unit of the line.
     */
    option_total: number;
    /**
     * Σ optional-field price, per unit of the line.
     */
    optional_total: number;
    /**
     * What the rule set aside or dropped, for a log or a preview.
     */
    notes?: Note[];
}

/**
 * A member's card for a balance against the next reward's cost.
 */
export interface LoyaltyCard {
    /**
     * Rewards the balance has already earned.
     */
    rewards_ready: number;
    /**
     * Progress towards the next reward, the earned ones set aside.
     */
    progress_to_next: number;
    /**
     * What the next reward still needs: the full cost on an exact multiple.
     */
    points_to_next_reward: number;
    /**
     * At least one reward is earned.
     */
    can_redeem: boolean;
}

/**
 * A menu category as the reader holds it: what the rule reads of it.
 */
export interface CombinedMenuCategory {
    id: string;
    name: string;
    name_translations?: Record<string, unknown> | null;
    /**
     * Missing or `null` is on.
     */
    is_active?: boolean;
    /**
     * Set (to anything): the category is deleted.
     */
    deleted_at?: string;
    /**
     * Whether the reader has a picture for it (missing is no).
     */
    has_picture?: boolean;
}

/**
 * A menu item and the options a line of it may pick.
 */
export interface CatalogView {
    item: ItemView;
    /**
     * The options (add-on items) a selection may name. Extra entries are
     * harmless; a picked id that is not here is [`crate::PriceError::UnknownOption`].
     */
    options?: OptionView[];
}

/**
 * A menu item as the API sends it (`/menu-items`, the public menu): the
 * fields the rule reads. Other fields are ignored.
 * (In TypeScript: `OrderItem`.)
 */
export interface OrderItem {
    id: string;
    name: string;
    /**
     * `{ "ar": "…", … }`; missing or `null` is none.
     */
    name_translations?: Record<string, unknown> | null;
    /**
     * Missing or `null` is no category.
     */
    category_id?: string;
}

/**
 * A menu item as the reader holds it: what the rule reads of it.
 */
export interface CombinedMenuItem {
    id: string;
    /**
     * The item's one real category.
     */
    category_id?: string;
    /**
     * Missing or `null` is on.
     */
    is_active?: boolean;
    /**
     * Whether the reader can sell it where it stands (a branch's or a
     * channel's availability). Missing or `null` is yes.
     */
    available?: boolean;
    /**
     * Set (to anything): the item is deleted.
     */
    deleted_at?: string;
}

/**
 * A named level on the dial ("Mazboot" at 1 tsp). Real units, like every
 * amount of the document.
 */
export interface Level {
    label: string;
    label_ar?: string;
    amount: number;
}

/**
 * A plan's limits. `None` is unlimited. Devices are counted per branch.
 */
export interface PlanLimits {
    /**
     * Live branches the organisation may have.
     */
    branches: number | null;
    /**
     * Active POS devices (tills) per branch.
     */
    pos_devices_per_branch: number | null;
    /**
     * Active kitchen screens per branch.
     */
    kds_devices: number | null;
    /**
     * Active waiter devices per branch.
     */
    waiter_devices: number | null;
}

/**
 * A plan's refusal: the code, and the feature it is about (when it is about
 * one).
 */
export interface Refusal {
    code: Code;
    feature: Feature | null;
}

/**
 * A priced combo line.
 */
export interface ComboQuote {
    /**
     * P, per combo unit.
     */
    price: number;
    /**
     * n: combo units on the line.
     */
    quantity: number;
    /**
     * One combo unit with its surcharges and add-ons.
     */
    unit_total: number;
    /**
     * One combo unit's picks à la carte at their chosen sizes, with add-ons.
     */
    list_unit: number;
    /**
     * `list_unit − unit_total` (negative when the combo costs more).
     */
    saving_unit: number;
    /**
     * In slot order (slot sort, slot position, then input order).
     */
    parts: PartQuote[];
}

/**
 * A priced line.
 */
export interface PricedLine extends PricedOptions {
    /**
     * One unit of the item at its size, before any option.
     */
    unit_price: number;
}

/**
 * A recipe line: its quantity in the ingredient's base unit and its cost per
 * base unit in piastres, `None` when the ingredient has no cost (or the line
 * links no ingredient).
 */
export interface CostLine {
    qty: number;
    cost_per_unit: number | null;
}

/**
 * A recipe's cost: the known lines' exact sum, rounded once.
 */
export interface RecipeCost {
    piastres: number;
    /**
     * `false` when any line has no cost: `piastres` is then a partial sum,
     * and the server shows no margin for it.
     */
    complete: boolean;
}

/**
 * A sale line as both sides state it.
 */
export interface LineShape {
    quantity: number;
    /**
     * The size-resolved unit price.
     */
    unit_price: Minor;
    addons: Addon[];
    /**
     * Optional-field prices.
     */
    optionals: Minor[];
}

/**
 * A selected add-on: its CHARGED delta per unit (already resolved at
 * selection time — swap families clamp upstream) and how many.
 */
export interface Addon {
    price_modifier: Minor;
    quantity: number;
}

/**
 * A size and what it costs at the branch.
 */
export interface SizeView {
    label: string;
    /**
     * The catalogue price (`menu_item_sizes.price`); `None` when only a
     * branch override names this label.
     */
    price?: number | null;
    is_active?: boolean;
    /**
     * The branch's price for this size (`branch_menu_size_overrides`).
     */
    branch_price?: number | null;
}

/**
 * A size's own start and ceiling on a drink (amount choices).
 */
export interface SizeSetting {
    label: string;
    start?: number;
    max?: number;
}

/**
 * A thing a plan switches on: a set of capabilities plus the surfaces that
 * have no capability of their own.
 */
export type Feature = "basira" | "bookings" | "branding" | "dawam" | "floor" | "inventory" | "kitchen" | "loyalty" | "online";

/**
 * An ingredient an option names.
 */
export interface IngredientRef {
    id: string;
    name: string;
    unit: string;
}

/**
 * An option (add-on item) as the rule reads it.
 */
export interface OptionView {
    id: string;
    name: string;
    /**
     * The add-on type (`milk_type`, `coffee_type`, `extra`, …).
     */
    kind: string;
    /**
     * The branch-effective price.
     */
    price: number;
    group_id?: string | null;
    /**
     * The group's effect (`none` | `adds` | `swaps`); `None` when the
     * option belongs to no group.
     */
    effect?: string | null;
    swap_category_id?: string | null;
    swap_category_slug?: string | null;
    /**
     * The ingredient an explicit swap option names as its replacement.
     */
    replaces?: IngredientRef | null;
    /**
     * The ingredient picking this option takes out of the drink ("Without
     * cashews"): the item's own recipe lines of it are not deducted. Lines an
     * add-on brought stay. Any group effect may carry one. Absent for every
     * other option, and never serialized then.
     */
    removes?: IngredientRef;
    /**
     * Its ingredient lines, in the server's order (ingredient name, then id).
     */
    ingredients?: IngredientLine[];
    /**
     * Per-size ingredient lines (menu modeling B9).
     */
    sized?: SizedLine[];
}

/**
 * An option a swap may be charged over.
 */
export interface BaseCandidate {
    option_id: string;
    name: string;
    /**
     * The add-on type (`milk_type`, `coffee_type`, `extra`, …).
     */
    kind: string;
    /**
     * Its branch-effective price.
     */
    price: number;
    group_id?: string | null;
    /**
     * Its group's swap category (whatever the group's effect).
     */
    swap_category_id?: string | null;
}

/**
 * An option's price or availability at a branch, on a channel, or both
 * (`menu_price_overrides`, `target_type = 'modifier_option'`): branch_channel
 * > branch > channel > the option's own price.
 */
export interface OptionPrice {
    option_id: string;
    branch_id?: string;
    /**
     * `in_mall` | `outside` | `umbrella` | `pickup`.
     */
    channel?: string;
    /**
     * Piastres; absent = the option's own price.
     */
    price?: number;
    /**
     * Absent = available.
     */
    is_available?: boolean;
}

/**
 * An optional field of the item.
 */
export interface OptionalView {
    id: string;
    price: number;
    /**
     * Offered on this size only.
     */
    size_label?: string | null;
}

/**
 * Everything [`super::check`] reads besides the document.
 */
export interface CheckContext {
    /**
     * The org tracks stock (inventory on its plan). Off: stock problems
     * are not raised.
     */
    inventory_on?: boolean;
    /**
     * The org's ingredient categories with their live ingredients.
     */
    categories?: CategoryFacts[];
    /**
     * The drinks the document names in `used_on` (and the owner drink).
     */
    drinks?: Map<string, DrinkFacts>;
    /**
     * The kind the choice was saved with; absent for a new choice.
     */
    saved_kind?: ChoiceKind;
    /**
     * An option of the saved choice has been sold (D3: the kind is fixed).
     */
    sold?: boolean;
    /**
     * Ids of options that exist in ANOTHER choice of the org: a document
     * may not claim them.
     */
    foreign_option_ids?: string[];
}

/**
 * Everything [`super::template`] reads.
 */
export interface TemplateContext {
    categories?: CategoryFacts[];
    /**
     * The drink the editor was opened from (Studio), if any.
     */
    drink?: DrinkFacts;
}

/**
 * Facts the server states about a saved choice. Read only: ignored on save.
 */
export interface ChoiceFacts {
    /**
     * An option of it has been sold: the kind is fixed (D3).
     */
    sold?: boolean;
    /**
     * The type old tills see (`legacy_addon_type`), written by the server.
     */
    till_type?: string;
    /**
     * A drink's private "Options" set from before choices (its options are
     * optional fields). Opens like any choice, on one drink only.
     */
    legacy_private?: boolean;
}

/**
 * How an option is recorded on the sale (`legacy_source`). Set when the
 * option is made and never changed: `addon` for every new option.
 */
export type SaleRecord = "addon" | "optional";

/**
 * How many options the customer may pick. Required = `min >= 1`; single =
 * `max == 1`; `max` absent = no cap.
 */
export interface PickRule {
    min: number;
    max?: number | null;
}

/**
 * How one option relates to the drink's recipe.
 */
export interface SwapTarget {
    /**
     * Ingredient category slug of the recipe line the choice replaces.
     */
    slug: string;
    /**
     * The group's explicit swap category; `None` = inferred from the type.
     */
    category_id?: string | null;
    /**
     * Family key: two choices with the same key cannot share a line.
     */
    family: string;
}

/**
 * One choice and everything that belongs to it.
 */
export interface ChoiceDoc {
    /**
     * Absent on a choice not saved yet.
     */
    id?: string;
    /**
     * Opaque. A save that sends the revision it read is refused (409
     * `CHOICE_CHANGED`) when someone saved in between.
     */
    revision?: string;
    name: string;
    name_ar?: string;
    kind: ChoiceKind;
    template?: TemplateKey;
    /**
     * Private to one drink (D4). Set when the choice is made; never moved.
     */
    owner_item_id?: string;
    is_active?: boolean;
    sort?: number;
    /**
     * List choices only.
     */
    pick?: PickRule;
    /**
     * Amount choices only.
     */
    amount?: AmountRule;
    stock: StockRule;
    /**
     * List choices only (an amount's unit option is in [`AmountRule`]).
     */
    options?: ChoiceOption[];
    used_on?: UsedOn[];
    /**
     * Amount choices: branches with levels of their own.
     */
    branches?: BranchSetting[];
    prices?: OptionPrice[];
    facts?: ChoiceFacts;
}

/**
 * One drink the choice is on, and what differs there.
 */
export interface UsedOn {
    item_id: string;
    /**
     * Where the choice sits among the drink's choices.
     */
    sort?: number;
    /**
     * Every live option, future ones included. False: only
     * [`Self::offered_option_ids`].
     */
    offers_all?: boolean;
    offered_option_ids?: string[];
    /**
     * The drink's own pick rule; absent = the choice's.
     */
    pick?: PickRule;
    /**
     * Amount choices: a size's own start and ceiling.
     */
    sizes?: SizeSetting[];
    /**
     * Amount choices: the drink's own levels; absent = the branch's, else
     * the choice's. `Some([])` names none.
     */
    stops?: Level[];
    /**
     * Read only, for the editor's table: the drink's name, its Arabic name,
     * its category and its size labels.
     */
    item_name?: string;
    item_name_ar?: string;
    category_id?: string;
    size_labels?: string[];
}

/**
 * One drink, as the checks of step 5 and the templates' drink test read it.
 */
export interface DrinkFacts {
    item_id: string;
    name: string;
    size_labels?: string[];
    recipe?: ChoiceDrinkLine[];
}

/**
 * One entry of the till's category row.
 */
export interface CategoryRowEntry {
    kind: CategoryRowKind;
    id: string;
}

/**
 * One ingredient category and its live ingredients.
 */
export interface CategoryFacts {
    id: string;
    /**
     * `milk`, `coffee_bean`, … (the swap family key reads it).
     */
    slug: string;
    name: string;
    ingredients?: IngredientFacts[];
}

/**
 * One ingredient line of an option (`addon_item_ingredients`).
 */
export interface IngredientLine {
    id?: string | null;
    name: string;
    unit: string;
}

/**
 * One ingredient line of an option's recipe (or of the amount's unit).
 */
export interface ChoiceRecipeLine {
    ingredient_id: string;
    /**
     * In the ingredient's own unit (`recipe_lines.quantity`).
     */
    quantity: number;
    /**
     * The size this line is for; absent = every size without a line of its
     * own (`recipe_lines.size_label`).
     */
    size_label?: string;
}

/**
 * One ingredient, as a template or a check needs it.
 */
export interface IngredientFacts {
    id: string;
    name: string;
    name_ar?: string;
    /**
     * The ingredient's stock unit (`g`, `ml`, `pcs`).
     */
    unit: string;
}

/**
 * One line of a cart: a menu item (`{ "item": … }`) or a combo
 * (`{ "combo": … }`).
 */
export type CartLineShape = { item: LineShape } | { combo: ComboShape };

/**
 * One line of a drink's own recipe (sizeless or one size's).
 */
export interface ChoiceDrinkLine {
    ingredient_id: string;
    category_id?: string;
    quantity: number;
    size_label?: string;
}

/**
 * One member category of a combined category as it is laid out: its heading
 * and its items.
 */
export interface CombinedSection {
    category_id: string;
    /**
     * The heading: the category's name as the reader sees it.
     */
    name: string;
    /**
     * The items under it, in the order the reader's menu lists them. Never
     * empty.
     */
    item_ids: string[];
}

/**
 * One menu item, priced for one branch.
 */
export interface ItemView {
    id: string;
    /**
     * The branch's item-level price override (`branch_menu_overrides`):
     * what a line with no size costs, and the fallback for a size the item
     * no longer sells.
     */
    branch_price?: number | null;
    /**
     * Every size the item has, and every size label the branch overrides,
     * in the item's display order (sort, then label).
     */
    sizes?: SizeView[];
    /**
     * The recipe size a line with no size is made from: the item's first
     * size (active first, then sort, then label) among the recipe's own
     * labels. `None` = no recipe at all (the server then reads `one_size`).
     */
    default_recipe_size?: string | null;
    /**
     * The recipe's lines, per size, in the server's order (size label, then
     * ingredient name). Only what the rule reads: the ingredient and its
     * category slug.
     */
    recipe?: RecipeLine[];
    /**
     * For each ingredient of the recipe: the options that carry it (as an
     * ingredient line, or as the ingredient they replace), in the server's
     * order (active first, then sort — missing last — then name, then id).
     * A swap is charged over the first candidate of the chosen option's
     * family, the chosen option's own group first.
     */
    bases?: BaseCandidates[];
    /**
     * The item's active optional fields.
     */
    optionals?: OptionalView[];
    /**
     * The choice groups attached to the item (active groups only), in the
     * server's order (attachment sort, then group name, then id; options by
     * sort, then name, then id). Read by the staff comp's input builder
     * ([`crate::staff`]), not by the pricing rule. Empty from a server older
     * than v0.4.0, which did not send it.
     */
    groups?: GroupView[];
}

/**
 * One named amount on a dose dial.
 */
export interface DoseStop {
    /**
     * What the stop is called ("Mazboot"): English, and every language
     * without a word of its own.
     */
    label: string;
    /**
     * Its Arabic name ("مظبوط"), where the shop gave one.
     */
    label_ar?: string;
    /**
     * The amount, in the rule's ticks like every number of it.
     */
    amount: number;
}

/**
 * One option as charged.
 */
export interface PricedOption {
    id: string;
    /**
     * The quantity charged (at least 1; a swap-family pick beside another
     * pick is always 1).
     */
    quantity: number;
    /**
     * The charge per unit of this option.
     */
    unit_price: number;
    /**
     * The option replaced part of the recipe (a swap, or the recipe's own
     * choice) rather than adding to it.
     */
    is_swap: boolean;
    /**
     * It is the recipe's own ingredient: charged nothing.
     */
    is_base: boolean;
    /**
     * An add-on that carries ingredient lines of its own.
     */
    has_ingredients: boolean;
    /**
     * What it swaps: set for every option of a swap family.
     */
    target?: SwapTarget | null;
    /**
     * The recipe ingredient it would replace, when the recipe has one.
     */
    base_ingredient?: string | null;
    /**
     * The ingredient it swaps in.
     */
    replacement?: Replacement | null;
    /**
     * Set when this is a DOSE ([`crate::dose`]): the amount sold. Then
     * `quantity` is 1 and `unit_price` is the charge for the whole dose, so
     * nothing that multiplies an option's price by its quantity ever
     * multiplies money by grams. Absent for every other option.
     */
    dose?: SoldDose;
    /**
     * The option a swap is charged over (the recipe's own choice).
     */
    over?: Over | null;
    /**
     * The recipe ingredient this option takes out ([`OptionView::removes`]):
     * the item's own lines of it are not deducted, before any swap runs.
     * Charged like any option. Absent for every other option.
     */
    removes?: IngredientRef;
}

/**
 * One option of a choice group, priced for the branch.
 */
export interface GroupOption {
    id: string;
    /**
     * The catalogue price (`addon_items.default_price`).
     */
    price: number;
    /**
     * The branch's price (`branch_addon_overrides.price_override`).
     */
    branch_price?: number | null;
    is_default?: boolean;
    /**
     * The option, its add-on item and the branch's availability all on.
     */
    is_active?: boolean;
}

/**
 * One option of a list choice.
 */
export interface ChoiceOption {
    /**
     * The option's id. The CLIENT makes the id of a new option (a v4 uuid),
     * so prices and allow-lists in the same document can name it. It equals
     * the old add-on id: tills send it, history keys on it.
     */
    id: string;
    name: string;
    name_ar?: string;
    /**
     * Piastres.
     */
    price?: number;
    is_active?: boolean;
    /**
     * The staff-drink allowance of a required list (`is_default`).
     */
    staff_default?: boolean;
    /**
     * What a `replace` option pours (`replaces_ingredient_id`).
     */
    pours_ingredient_id?: string;
    /**
     * "Without cashews": the drink's own lines of it are not deducted
     * (`removes_ingredient_id`).
     */
    takes_out_ingredient_id?: string;
    recipe?: ChoiceRecipeLine[];
    /**
     * Read only. Absent on a new option (it will be `addon`).
     */
    sale_record?: SaleRecord;
}

/**
 * One optional field as charged.
 */
export interface PricedOptional {
    id: string;
    price: number;
}

/**
 * One part line of a combo line. The `unit`/per-pick figures are for ONE
 * combo unit; the rest are for the whole line (n combo units).
 */
export interface PartQuote {
    /**
     * Index into the input picks.
     */
    pick_index: number;
    slot_id: string;
    menu_item_id: string;
    /**
     * The pick's size, else its included size.
     */
    size_label: string;
    included_size_label: string;
    /**
     * Units per combo unit.
     */
    pick_quantity: number;
    /**
     * The part line's quantity: pick quantity × n.
     */
    quantity: number;
    /**
     * The item's normal price at the chosen size (so `unit_price × quantity
     * − line_total` is what the combo saved on this line).
     */
    unit_price: number;
    /**
     * This part's share of ONE P.
     */
    share_unit: number;
    /**
     * Per pick unit: the choice's surcharge + the size's extra.
     */
    surcharge_unit: number;
    /**
     * n × share_unit.
     */
    combo_share: number;
    /**
     * n × pick quantity × surcharge_unit.
     */
    combo_surcharge: number;
    /**
     * combo_share + combo_surcharge.
     */
    line_total: number;
    /**
     * The pick's add-ons and optional fields, priced per unit of the part.
     */
    options: PricedOptions;
    /**
     * option_total + optional_total, per unit of the part.
     */
    extras_unit: number;
    /**
     * extras_unit × quantity.
     */
    addons_total: number;
}

/**
 * One per-size ingredient line of an option (`recipe_lines`).
 */
export interface SizedLine {
    size_label: string;
    id: string;
    name: string;
    unit: string;
}

/**
 * One pick of a combo line, per ONE combo unit: madar-catalog's
 * `combo::PartQuote` figures the line is charged by.
 */
export interface PickShape {
    /**
     * Units of the pick per combo unit.
     */
    quantity: number;
    /**
     * What one unit of it adds to the combo's price: its choice's surcharge
     * plus a bigger size's extra (`PartQuote::surcharge_unit`).
     */
    surcharge_unit: Minor;
    /**
     * Its add-ons and optional fields, per unit (`PartQuote::extras_unit`);
     * 0 for a pick without any.
     */
    extras_unit?: Minor;
}

/**
 * One pick, with its item's view (branch-priced) and its category.
 */
export interface PickIn {
    slot_id: string;
    view: CatalogView;
    /**
     * The picked item's category (a category choice admits it by this).
     */
    category_id?: string | null;
    /**
     * Its size, add-ons and optional fields.
     */
    selection?: Selection;
    /**
     * Units per combo unit.
     */
    quantity?: number;
}

/**
 * One picked option.
 */
export interface Pick {
    id: string;
    quantity?: number;
}

/**
 * One problem of a document.
 */
export interface Problem {
    step: ChoiceStep;
    /**
     * Where, as a path into the document: `name`, `options[2].name`,
     * `amount.step`, `used_on[0].sizes[1].max`, `prices[3].price`.
     */
    field: string;
    /**
     * A stable code the clients word (`choices.problem.<code>` in both
     * dashboards' strings). See the list in the M3 brief.
     */
    code: string;
    /**
     * Blocking problems refuse a save; the others are warnings.
     */
    blocking: boolean;
}

/**
 * One recipe line, as far as the swap rule reads it.
 */
export interface RecipeLine {
    size_label: string;
    /**
     * The ingredient's category slug (`milk`, `coffee_bean`, …); `None`
     * for a line with no ingredient.
     */
    category?: string | null;
    ingredient_id?: string | null;
}

/**
 * One row of a management list.
 */
export interface CombinedListed {
    /**
     * The position of the combined category in the list that was passed.
     */
    index: number;
    /**
     * Whether the branch asked about hides it (never for a branch's own, and
     * never when no branch was named).
     */
    hidden: boolean;
}

/**
 * One row of a sheet: an option (list) or a level chip (amount).
 */
export interface PreviewRow {
    /**
     * The option id (list) or absent (a level).
     */
    option_id?: string;
    /**
     * In the language asked for (Arabic name when there is one and `ar`).
     */
    label: string;
    /**
     * What it adds to the line, piastres (a list option's price; for a
     * `replace` choice the price before the drink's own is taken off).
     * Absent for a level.
     */
    price?: number;
    /**
     * A level's amount, real units.
     */
    amount?: number;
}

/**
 * One sheet (the till's or the storefront's).
 */
export interface PreviewSheet {
    title: string;
    /**
     * `pick_exactly_one` | `pick_one_at_most` | `pick_any` | `pick_between`
     * | `pick_at_least` | `amount_dial`: the clients word it
     * (`choices.preview.caption.<code>`, with `{min}` / `{max}`).
     */
    caption: string;
    min?: number;
    max?: number;
    required: boolean;
    /**
     * List: the active options, in order. Amount: the levels as chips.
     */
    rows?: PreviewRow[];
    /**
     * Amount: the dial's numbers.
     */
    dial?: PreviewDial;
}

/**
 * One size of a [`MenuChoice`].
 */
export interface MenuSize {
    label: string;
    extra: number;
}

/**
 * One size's starting amount, and its own ceiling where it has one.
 */
export interface SizeAmount {
    label: string;
    amount: number;
    /**
     * The most this size may be dialled to, where it is less than the
     * group's `max` (a single takes up to 15 g, a double up to 30). Absent:
     * the group's.
     */
    max?: number;
}

/**
 * One slot: what a customer picks `min..=max` of.
 */
export interface SlotView {
    id: string;
    name?: string;
    sort?: number;
    min: number;
    max: number;
    default_item_id?: string | null;
    default_size_label?: string | null;
    choices: ChoiceView[];
}

/**
 * One template as the editor offers it.
 */
export interface TemplateOffer {
    key: TemplateKey;
    kind: ChoiceKind;
    /**
     * It can be used here.
     */
    fits: boolean;
    /**
     * Why not, as a code the clients word (`choices.template.why.<code>`):
     * `no_milk_category`, `no_bean_category`, `drink_has_no_milk`,
     * `drink_has_no_beans`. Absent when it fits.
     */
    reason?: string;
    /**
     * The new document it starts (no id, no revision, no `used_on` unless
     * opened from a drink: then that drink). Absent when it does not fit.
     */
    doc?: ChoiceDoc;
}

/**
 * One window, as the `sale_windows` row and the feed carry it.
 */
export interface Window {
    /**
     * `None` = every branch.
     */
    branch_id?: string | null;
    /**
     * bit0 = Sunday … bit6 = Saturday; 127 = every day.
     */
    weekdays?: number;
    starts_at?: string | null;
    ends_at?: string | null;
    /**
     * The first day (inclusive) the window starts on.
     */
    valid_from?: string | null;
    /**
     * The last day (inclusive) the window starts on.
     */
    valid_to?: string | null;
}

/**
 * Something the rule set aside.
 */
export type Note = { note: "collapsed_family" } | { note: "optional_not_found"; id: string } | { note: "optional_size_mismatch"; id: string; size_label: string };

/**
 * Stock: the effect, and the ingredient category a `replace` swaps.
 */
export interface StockRule {
    effect: StockEffect;
    /**
     * The ingredient category a `replace` choice swaps (`swap_category_id`).
     * Required for `replace`, absent otherwise.
     */
    category_id?: string;
}

/**
 * The amount a dose option was sold in.
 */
export interface SoldDose {
    /**
     * The amount in ticks (`amount × 10^decimals`).
     */
    ticks: number;
    decimals: number;
}

/**
 * The dial of an amount choice.
 */
export interface PreviewDial {
    min: number;
    max: number;
    step: number;
    start: number;
    unit?: string;
    stops?: Level[];
}

/**
 * The editor step a problem belongs to (the rail shows a dot there).
 */
export type ChoiceStep = "kind" | "options" | "amount" | "prices" | "stock" | "used_on";

/**
 * The ingredient a swap puts in the cup.
 */
export interface Replacement {
    id: string | null;
    name: string;
    unit: string;
}

/**
 * The option a swap is charged over.
 */
export interface Over {
    id: string;
    name: string;
    price: number;
}

/**
 * The options carrying one recipe ingredient, in the server's order.
 */
export interface BaseCandidates {
    ingredient_id: string;
    candidates?: BaseCandidate[];
}

/**
 * The rule of an amount choice. Decimals are not stated: they follow the
 * numbers (any tenth → 1, else 0; a hundredth is an error).
 */
export interface AmountRule {
    min: number;
    max: number;
    step: number;
    /**
     * Where the dial starts (stored `amount_default`).
     */
    start: number;
    unit?: string;
    unit_ar?: string;
    if_untouched: Untouched;
    /**
     * The choice's own named levels (the organisation's).
     */
    stops?: Level[];
    /**
     * The price of ONE unit, piastres (the unit option's price).
     */
    price_per_unit?: number;
    /**
     * What ONE unit deducts (the unit option's recipe).
     */
    unit_recipe?: ChoiceRecipeLine[];
    /**
     * The hidden unit option's id (read only; the server creates and keeps
     * it). Absent on a choice not saved yet.
     */
    unit_option_id?: string;
}

/**
 * The template a choice was started from. Provenance only
 * (`modifier_groups.template_key`); it never changes behaviour.
 */
export type TemplateKey = "milk" | "beans" | "extras" | "sugar" | "espresso";

/**
 * What a plan switches on.
 */
export interface Entitlements {
    features: Feature[];
    limits: PlanLimits;
    /**
     * May a till hold the realtime stream. Free tills poll instead.
     */
    realtime: boolean;
}

/**
 * What a slot admits: one item, or every `kind = 'item'` item of a category.
 */
export interface ChoiceView {
    id?: string | null;
    menu_item_id?: string | null;
    category_id?: string | null;
    /**
     * Per pick unit (C9's per-choice surcharge).
     */
    surcharge?: number;
    /**
     * The size P covers; `None` = the item's cheapest active size.
     */
    included_size_label?: string | null;
    /**
     * The owner's price for a bigger size; a size with no row costs its
     * usual difference over the included size.
     */
    size_surcharges?: SizeSurcharge[];
    sort?: number;
}

/**
 * What an amount choice sells when the teller does not touch the dial.
 */
export type Untouched = "sell_start" | "sell_none";

/**
 * What an entry of the till's category row is.
 */
export type CategoryRowKind = "combined" | "category";

/**
 * What kind of choice it is.
 */
export type ChoiceKind = "list" | "amount";

/**
 * What leaves stock when the choice is chosen.
 */
export type StockEffect = "none" | "recipe" | "replace";

/**
 * What the document will show.
 */
export interface PreviewSheets {
    till: PreviewSheet;
    storefront: PreviewSheet;
    /**
     * Sample receipt lines in the language asked for ("Oat +15.00",
     * "Sugar: Mazboot (1 tsp)", "Espresso 18.0 g"): one per active option
     * (list, at most 3) or the start amount (amount), written by the same
     * rule the sale writes its line names with ([`crate::dose::line_name`]).
     */
    receipt_lines?: string[];
}

/**
 * Where a combined category's picture comes from.
 */
export type CombinedPictureSource = "override_catalog" | "matched" | "category" | "none";

/**
 * Where a food cost (cost ÷ price) sits; the margin badge uses the same
 * cut-offs.
 */
export type Band = "good" | "fair" | "poor";

/**
 * Why a combo line cannot be priced. [`ComboRefusal::code`] is the API's.
 */
export type ComboRefusal = { refusal: "unknown_slot"; slot_id: string } | { refusal: "too_few"; slot_id: string; min: number; got: number } | { refusal: "too_many"; slot_id: string; max: number; got: number } | { refusal: "not_allowed"; slot_id: string; menu_item_id: string } | { refusal: "bad_quantity"; slot_id: string } | { refusal: "price"; menu_item_id: string; error: PriceError };

/**
 * Why a line cannot be priced. The server answers the first with a 400 and
 * the second with a 404; the till drops an unknown option before it asks.
 */
export type PriceError = { error: "no_priced_size" } | { error: "unknown_option"; id: string };

/**
 * Why a plan said no. The strings are the API's error codes.
 */
export type Code = "plan_feature" | "plan_branch_limit" | "plan_device_limit" | "plan_no_realtime" | "plan_till_inactive";

/** Whole piastres. */
export type Minor = number;

export interface SizeSurcharge {
    size_label: string;
    surcharge: number;
}


/**
 * What a stored discount rule (`discount_type`, `value` as a decimal
 * string: `"0.10"` is 10 % off) takes off `subtotal`, clamped to
 * `[0, subtotal]` (madar-money `bill::rule_of` + `discount_on`).
 */
export function bill_discount(subtotal: number, discount_type: string | null | undefined, value: string): number;

/**
 * The branch-local business date of an instant (epoch ms).
 */
export function business_date(tz: string, at_ms: number): string;

/**
 * What a cart line is charged: one unit × its quantity.
 */
export function cart_line_total(line: CartLineShape): number;

/**
 * One unit of a cart line: an item's unit price and its extras, or a
 * combo's price and what its picks add.
 */
export function cart_line_unit(line: CartLineShape): number;

/**
 * A cart's items total, before any deal, discount, tax or fee (the
 * cart quote's `items_total`).
 */
export function cart_subtotal(lines: CartLineShape[]): number;

/**
 * The positions of `categories` in the order the POS shows them to a
 * reader in `locale`: `display_order` (missing or `null` is 0), then the
 * name they read, by code point, then `id`. Pass the API's categories as
 * they are (other fields are ignored) and read them back with
 * `order.map((i) => categories[i])`.
 */
export function category_order(categories: OrderCategory[], locale: string): number[];

/**
 * What one unit of a pick adds to the combo's price, from the public
 * menu's choice (its surcharge plus its size's extra); `null` is the
 * included size.
 */
export function combo_choice_extra(choice: MenuChoice, size_label?: string | null): number;

/**
 * What a combo's picks add to ONE combo unit.
 */
export function combo_extras(picks: PickShape[]): number;

/**
 * A combo line of `n` units (madar-catalog `combo::quote`).
 */
export function combo_quote(combo: ComboView, picks: PickIn[], n: number): ComboQuote | ComboRefusal;

/**
 * What a plan switches on: its features, limits (`null` is unlimited) and
 * whether its tills hold a realtime stream. `"free"` is Free; any other
 * value is Paid, so an old server never locks a paying shop out.
 */
export function entitlements(plan: string): Entitlements;

/**
 * The positions of `items` in the order a reader in `locale` sees the
 * menu: by category (`category_order`'s order of `categories`), then
 * the name they read, by code point, then `id`. An item with no
 * category, or whose category is not in `categories` or is switched off
 * there (`is_active: false`), comes after the rest. Pass the API's items
 * and categories as they are (other fields are ignored; leave deleted
 * categories out) and read the items back with
 * `order.map((i) => items[i])`.
 */
export function item_order(items: OrderItem[], categories: OrderCategory[], locale: string): number[];

/**
 * The card for `balance` against `next_reward_cost`.
 */
export function loyalty_card(balance: number, next_reward_cost: number): LoyaltyCard;

/**
 * How many steps of a `cost`-step stamp row `earned` fills; `null` when
 * the card has no row (a cost of 0 or less, or above 12).
 */
export function loyalty_stamps(earned: number, cost: number): number | null;

/**
 * What `option_id` alone is charged on a line of `size_label`; `null`
 * for an option not in the view.
 */
export function option_charge(view: CatalogView, size_label: string | null | undefined, option_id: string): number | null;

/**
 * The canonical phone (E.164 digits, no `+`), or `null` when `raw` is
 * not a phone number.
 */
export function phone_canonical(raw: string): string | null;

/**
 * A menu-item line: its size price, then its options.
 */
export function price_line(view: CatalogView, selection: Selection): PricedLine | PriceError;

/**
 * A line's options and optional fields, priced without its size.
 */
export function price_options(view: CatalogView, selection: Selection): PricedOptions | PriceError;

/**
 * What a scanned or typed string is: `{kind: "token" | "phone" | "partial",
 * value}`. Feed it every keystroke of a wedge scanner and act once `kind`
 * is not `partial`.
 */
export function scan_classify(raw: string): { kind: 'token' | 'phone' | 'partial'; value: string };

/**
 * One unit of the item at `size_label` before any option (madar-catalog
 * `unit_price`).
 */
export function unit_price(item: ItemView, size_label?: string | null): number | PriceError;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly bill_discount: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly business_date: (a: number, b: number, c: number) => [number, number, number, number];
    readonly cart_line_total: (a: any) => [number, number, number];
    readonly cart_line_unit: (a: any) => [number, number, number];
    readonly cart_subtotal: (a: number, b: number) => [number, number, number];
    readonly category_order: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly combo_choice_extra: (a: any, b: number, c: number) => [number, number, number];
    readonly combo_extras: (a: number, b: number) => [number, number, number];
    readonly combo_quote: (a: any, b: number, c: number, d: number) => [number, number, number];
    readonly entitlements: (a: number, b: number) => [number, number, number];
    readonly item_order: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly loyalty_card: (a: number, b: number) => [number, number, number];
    readonly loyalty_stamps: (a: number, b: number) => [number, number, number];
    readonly option_charge: (a: any, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly phone_canonical: (a: number, b: number) => [number, number, number];
    readonly price_line: (a: any, b: any) => [number, number, number];
    readonly price_options: (a: any, b: any) => [number, number, number];
    readonly scan_classify: (a: number, b: number) => [number, number, number];
    readonly unit_price: (a: any, b: number, c: number) => [number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
