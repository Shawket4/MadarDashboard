/* eslint-disable */
// @ts-nocheck
import type { KitchenChitPrint } from './kitchenChitPrint';
import type { OrgSocialLinks } from './orgSocialLinks';
import type { ServePick } from './servePick';
import type { TillCloseReport } from './tillCloseReport';

export interface Org {
  /** @nullable */
  brand_accent?: string | null;
  /**
     * The card palette derived from `logo_url` when it was uploaded
     * (`orgs::branding`). Read-only over the API: there is nothing to set, and
     * nothing a client may set — the point of deriving is that a shop cannot
     * choose two colours nobody can read.
     * @nullable
     */
  brand_background?: string | null;
  /**
     * A wide photograph for the loyalty card. Own-org editable, like the logo.
     * @nullable
     */
  brand_card_image?: string | null;
  /** @nullable */
  brand_foreground?: string | null;
  /**
     * True when the logo is a shape on transparency, so a card may repaint it
     * for contrast (`branding::is_mark`). NULL until it has been looked at.
     * @nullable
     */
  brand_logo_is_mark?: boolean | null;
  /**
     * Charge the prices set per channel online (D7): branch_channel > branch
     * > channel > catalogue. Off by default. Tills never read it. Additive.
     */
  charge_channel_prices?: boolean;
  currency_code: string;
  /** The branding tier. Super admin only — see `UpdateOrgRequest`. */
  custom_branding: boolean;
  id: string;
  is_active: boolean;
  /**
     * When the till prints kitchen chits: the business rule, which every
     * branch without its own follows. The owner sets it. Additive.
     */
  kitchen_chit_print?: KitchenChitPrint;
  /** @nullable */
  logo_url?: string | null;
  /**
     * How many factories this org may have (Release D, a location of kind
     * `factory`); `null` = unlimited. Default 1. Set by a super admin, like
     * `max_warehouses`. Additive.
     * @nullable
     */
  max_factories?: number | null;
  /**
     * How many warehouses this org may have; `null` = unlimited. Set by a
     * super admin (WAREHOUSE_DESIGN.md).
     * @nullable
     */
  max_warehouses?: number | null;
  /**
     * Switched-on modules: `pos`, `dawam`, `factory` (PS-2). Switching one off hides it
     * and keeps every record.
     */
  modules: string[];
  name: string;
  /**
     * `free` | `paid`. What the organization may use (madar-plan): Free is
     * POS only, one branch, one till; Paid is the whole product. Super admin
     * changes it (`PATCH /orgs/{id}`).
     */
  plan: string;
  /** @nullable */
  receipt_footer?: string | null;
  /**
     * Every dine-in sale must belong to a table. No effect where a branch has
     * no floor authored — a shop cannot be made to seat somebody in a room
     * with no seats.
     */
  require_table_for_orders: boolean;
  /**
     * When a till asks "Who's serving?": the organisation's rule, which every
     * branch without its own (`Branch::serve_pick`) follows. The owner sets
     * it. Additive.
     */
  serve_pick?: ServePick;
  /** Fraction of the bill added as a service charge; `0` disables it. */
  service_charge_rate: number;
  /** Whether the service charge is itself taxed. */
  service_charge_taxable: boolean;
  /** `admin` (the super admin made the org) | `self` (the shop signed up). */
  signup_source: string;
  /**
     * `None` when the shop has no address of its own. Never an empty string —
     * the column holds NULL for that and a CHECK keeps it so.
     * @nullable
     */
  slug?: string | null;
  /** Where else to find the shop, keyed by platform. See `orgs::social`. */
  social_links: OrgSocialLinks;
  /**
     * `true` = menu prices already contain the tax, and the receipt breaks it
     * out backwards rather than adding it on at the till.
     */
  tax_inclusive: boolean;
  /**
     * Tax rate as a decimal (e.g. `0.14` for 14% VAT).
     * Stored as `BigDecimal` internally; transmitted as a JSON number.
     */
  tax_rate: number;
  /**
     * What a till shows when a teller closes it: the business rule, which
     * every branch without its own follows (and every person without theirs
     * follows the branch). The owner sets it. Additive.
     */
  till_close_report?: TillCloseReport;
  /**
     * IANA timezone name. The org-level default that branches inherit when
     * their own timezone is unset. Defaults to `Africa/Cairo`.
     */
  timezone: string;
}
