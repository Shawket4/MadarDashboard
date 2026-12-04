import { useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import { Ban, Check, ChefHat, Clock, PackageCheck } from "lucide-react";

import { Spinner } from "@/components/ui/spinner";
import { useOrderFlowTrack } from "@/data/api/generated/api";
import type { FlowTrack, FlowTrackUnit } from "@/data/api/generated/models";
import { APP_TZ } from "@/data/config/constants";
import { StorefrontShell } from "@/features/public-shell/storefront-shell";
import { usePublicBrand } from "@/features/public-shell/use-brand";
import { usePublicTheme } from "@/features/public-shell/use-public-theme";
import { fmtTime } from "@/lib/format";
import { DISTANCE, recipes, Stagger } from "@/lib/motion";

/** The forward line, in order, with the time each step carries. */
const STEPS = [
  { key: "preparing", at: "started_at", icon: ChefHat },
  { key: "ready", at: "ready_at", icon: PackageCheck },
  { key: "handed_over", at: "done_at", icon: Check },
] as const;

const DONE = new Set(["handed_over", "closed_at_till_close", "cancelled"]);
const POLL_MS = 15_000;

/**
 * The page a receipt's tracking QR opens: this order's step (preparing, ready,
 * handed over), for the customer. The token is the receipt's and names nothing
 * else; the page shows no name, no phone and no price.
 *
 * The QR is printed even when the till is offline, so the order may not have
 * reached the server yet when it is scanned. That is not "not found": the page
 * says the order is on its way and keeps asking, and fills in by itself.
 */
export function FlowTrackingPage({ token }: { token: string }) {
  const { t } = useTranslation();

  useLayoutEffect(() => {
    usePublicTheme.getState().apply();
    return () => usePublicTheme.getState().restoreGlobal();
  }, []);

  const { data, isLoading } = useOrderFlowTrack(token, {
    query: {
      // Ask again while anything is still waiting, and while the order has not
      // arrived yet (a sale rung offline); stop once every unit is done.
      refetchInterval: (query) => {
        const d = query.state.data as FlowTrack | undefined;
        return d && d.units.every((u) => DONE.has(u.step)) ? false : POLL_MS;
      },
      retry: false,
    },
  });
  // The token names no organisation, so the chrome stays Madar's.
  const brand = usePublicBrand(undefined);

  if (isLoading) {
    return (
      <StorefrontShell brand={brand} product="ordering">
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground" role="status">
          <Spinner className="size-6" />
          <p className="text-sm">{t("order.track.loading", "Loading your order…")}</p>
        </div>
      </StorefrontShell>
    );
  }

  if (!data) {
    return (
      <StorefrontShell brand={brand} product="ordering">
        <div className="flex flex-col items-center gap-3 py-16 text-center" role="status">
          <Clock className="size-12 text-muted-foreground" />
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
            {t("order.flowTrack.pendingTitle", "Your order is on its way to us")}
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("order.flowTrack.pendingBody", "If you have just paid, it will appear here in a moment. This page updates by itself.")}
          </p>
        </div>
      </StorefrontShell>
    );
  }

  const tz = data.timezone || APP_TZ;
  const number = data.order_number != null ? `#${data.order_number}` : (data.order_ref ?? "");
  const many = data.units.length > 1;
  return (
    <StorefrontShell brand={brand} product="ordering">
      <Stagger register="brand" recipe={recipes.rise("brand", DISTANCE.md)} className="space-y-5">
        <div className="text-center">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">{headline(t, data.units)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.shop_name}
            {data.branch_name ? ` · ${data.branch_name}` : ""}
          </p>
          {number ? (
            <p className="mt-3 font-serif text-2xl font-semibold tracking-wider tabular-nums text-foreground" dir="ltr">
              {number}
            </p>
          ) : null}
        </div>
        {data.units.map((u, i) => (
          <UnitCard key={`${u.started_at}:${i}`} unit={u} tz={tz} title={many ? unitTitle(t, u, i) : null} />
        ))}
      </Stagger>
    </StorefrontShell>
  );
}

type T = ReturnType<typeof useTranslation>["t"];

/** The page's one-line answer: what the customer should do now. */
function headline(t: T, units: FlowTrackUnit[]): string {
  const open = units.filter((u) => !DONE.has(u.step));
  if (open.some((u) => u.step === "ready")) return t("order.flowTrack.headline.ready", "Your order is ready");
  if (open.length > 0) return t("order.flowTrack.headline.preparing", "Your order is being prepared");
  if (units.length > 0 && units.every((u) => u.step === "cancelled")) return t("order.flowTrack.headline.cancelled", "This order was cancelled");
  return t("order.flowTrack.headline.done", "Your order was handed over");
}

function unitTitle(t: T, u: FlowTrackUnit, index: number): string {
  return t("order.flowTrack.round", { n: u.round_number ?? index + 1, defaultValue: "Round {{n}}" });
}

function UnitCard({ unit, tz, title }: { unit: FlowTrackUnit; tz: string; title: string | null }) {
  const { t } = useTranslation();
  const cancelled = unit.step === "cancelled";
  const closed = unit.step === "closed_at_till_close";
  const currentIdx = STEPS.findIndex((s) => s.key === unit.step);
  return (
    <div className="space-y-3 rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
      {title ? <p className="text-sm font-semibold text-foreground">{title}</p> : null}
      {cancelled || closed ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Ban aria-hidden className="size-4" />
          {cancelled
            ? t("order.flowTrack.cancelled", "Cancelled")
            : t("order.flowTrack.closed", "Closed for the day. Ask at the counter if you have not received it.")}
        </p>
      ) : (
        <ol>
          {STEPS.map((step, idx) => {
            const done = idx <= currentIdx;
            const active = idx === currentIdx;
            const Icon = step.icon;
            const ts = unit[step.at];
            const last = idx === STEPS.length - 1;
            return (
              <li key={step.key} className="flex gap-3" aria-current={active ? "step" : undefined}>
                <div className="flex flex-col items-center">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      done ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                    } ${active ? "ring-4 ring-brand/20" : ""}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  {!last ? (
                    <span className="relative my-1 w-0.5 flex-1 bg-border">
                      <span
                        className={`absolute inset-0 origin-top bg-brand transition-transform duration-brand ease-expo ${
                          idx < currentIdx ? "scale-y-100" : "scale-y-0"
                        }`}
                      />
                    </span>
                  ) : null}
                </div>
                <div className={last ? "pb-0" : "pb-5"}>
                  <p className={`text-sm font-medium ${done ? "text-foreground" : "text-muted-foreground"}`}>
                    {t(`order.flowTrack.step.${step.key}`, STEP_FALLBACK[step.key])}
                  </p>
                  {done && ts ? <p className="text-xs tabular-nums text-muted-foreground">{fmtTime(ts, tz)}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {unit.items.length > 0 ? (
        <ul className="space-y-1.5 border-t border-border/70 pt-3">
          {unit.items.map((item, i) => (
            <li key={`${item.name}:${i}`} className="flex justify-between gap-3 text-sm text-foreground">
              <span dir="auto">
                {item.name}
                {item.size_label ? <span className="text-muted-foreground">{` · ${item.size_label}`}</span> : null}
              </span>
              <span className="tabular-nums text-muted-foreground">×{item.quantity}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const STEP_FALLBACK = {
  preparing: "Preparing",
  ready: "Ready",
  handed_over: "Handed over",
} as const;
