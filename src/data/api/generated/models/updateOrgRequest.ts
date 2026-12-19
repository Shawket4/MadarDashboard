/* eslint-disable */
// @ts-nocheck
import type { KitchenChitPrint } from './kitchenChitPrint';
import type { ServePick } from './servePick';
import type { TillCloseReport } from './tillCloseReport';
import type { UpdateOrgRequestSocialLinks } from './updateOrgRequestSocialLinks';

export interface UpdateOrgRequest {
  /**
     * Charge channel prices online (see [`Org`]); absent keeps it. Same path
     * and permission as `serve_pick`.
     * @nullable
     */
  charge_channel_prices?: boolean | null;
  /** @nullable */
  currency_code?: string | null;
  /**
     * May this organisation wear its own mark and colours on the customer's
     * card and signup page? A paid tier, and this endpoint is already
     * super-admin only — which is the whole reason it lives here rather than
     * with the other branding controls an org manager can reach.
     * @nullable
     */
  custom_branding?: boolean | null;
  /** @nullable */
  is_active?: boolean | null;
  kitchen_chit_print?: KitchenChitPrint | null;
  /**
     * `null` clears the logo; absent leaves it unchanged. To set a new
     * logo, use `PUT /orgs/{id}/logo` (multipart) instead — JSON updates
     * only accept the clear-to-null case here.
     * @nullable
     */
  logo_url?: string | null;
  /**
     * Factories this org may have. `null` = unlimited; absent = unchanged.
     * Super admin only, like `max_warehouses`.
     * @nullable
     */
  max_factories?: number | null;
  /**
     * Warehouses this org may have. `null` = unlimited; absent = unchanged.
     * @nullable
     */
  max_warehouses?: number | null;
  /**
     * `pos`, `dawam`: at least one (PS-2, SA-5). Super admin only, like the
     * rest of this endpoint.
     * @nullable
     */
  modules?: string[] | null;
  /** @nullable */
  name?: string | null;
  /**
     * `free` | `paid`. Super admin only. Paid -> Free keeps every branch and
     * all data, switches the paid features off (the capability ceiling), and
     * leaves ONE till per branch active (the most recently used); Free -> Paid
     * switches every till back on. A repeat of the current plan changes nothing.
     * @nullable
     */
  plan?: string | null;
  /** @nullable */
  receipt_footer?: string | null;
  /** @nullable */
  require_table_for_orders?: boolean | null;
  serve_pick?: ServePick | null;
  /** @nullable */
  service_charge_rate?: number | null;
  /** @nullable */
  service_charge_taxable?: boolean | null;
  /** @nullable */
  slug?: string | null;
  /**
     * Where else to find the shop. Validated against a closed list of
     * platforms and `https` only — these are printed onto a customer's wallet
     * pass, and a card that renders whatever was typed can be made to say
     * anything. See `orgs::social`.
     * @nullable
     */
  social_links?: UpdateOrgRequestSocialLinks;
  /** @nullable */
  tax_inclusive?: boolean | null;
  /** @nullable */
  tax_rate?: number | null;
  till_close_report?: TillCloseReport | null;
  /**
     * IANA timezone name (e.g. `Africa/Cairo`). Validated against the
     * PostgreSQL timezone database. Branches inherit this when their own
     * timezone is unset.
     * @nullable
     */
  timezone?: string | null;
}
