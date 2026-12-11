/**
 * May the signed-in person void THIS sale from the dashboard?
 *
 * The server (MadarRust `orders/handlers.rs` void_order) asks for `orders.void`,
 * then judges the sale against that capability's limits: `own` (only a sale
 * they rang up themselves: the ORDER's teller, never the till's opener) and
 * `max_age_minutes` (whole minutes from the sale to now). Over a limit it wants
 * a manager's live approval, which only the till collects. So:
 * - `none`: not held. The action is not shown.
 * - `over_limit`: held, but not for this sale. Shown disabled, saying why.
 * - `allowed`: the click goes through.
 * Same rule as madar-authz `acts::void_facts` + `decide` (sweep WEB-11).
 */
import type { Authz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";

export type VoidAccess = "allowed" | "over_limit" | "none";

export function voidAccess(
  authz: Pick<Authz, "can" | "limitsOf">,
  order: { teller_id?: string | null; created_at: string },
  meId: string | null | undefined,
  nowMs: number = Date.now(),
): VoidAccess {
  if (!authz.can(Cap.ordersVoid)) return "none";
  const limits = authz.limitsOf(Cap.ordersVoid) as { own?: boolean | null; max_age_minutes?: number | null } | undefined;
  if (limits?.own && (!meId || order.teller_id !== meId)) return "over_limit";
  if (limits?.max_age_minutes != null) {
    const age = Math.max(0, Math.floor((nowMs - Date.parse(order.created_at)) / 60_000));
    if (age > limits.max_age_minutes) return "over_limit";
  }
  return "allowed";
}
