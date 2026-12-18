import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Bike, MapPin, ShieldCheck, ShoppingBag, Store, Umbrella } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { z } from "zod";

import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { PaneHeader } from "@/features/settings/pane-header";
import { ChannelPricesSection } from "@/features/settings/channel-prices-card";
import { Skeleton } from "@/components/ui/skeleton";
import { TimePicker } from "@/components/app/time-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { putBranchSettings, useGetBranchSettings, useListDiscounts } from "@/data/api/generated/api";
import type { BranchSettingsInput } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { Presence, usePop, useShake } from "@/lib/motion";
import { invalidateBranchSettings } from "./util";
import { egpToPiastres, fmtMoney, fmtPercent, piastresToEgp, rateOf } from "@/lib/format";
import { getTranslatedName } from "@/lib/translation";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";

const NO_DISCOUNT = "none";

/** Backend `NaiveTime` is `HH:MM:SS`; the TimePicker uses the same string (or null). */
const timeOrNull = (v: string | null | undefined): string | null => v || null;

const numOrNull = (v: number | null | undefined): number | null =>
  v === null || v === undefined || Number.isNaN(v) ? null : v;

// ── Branch settings card ────────────────────────────────────────────────────────

function BranchSettingsCard({ branchId }: { branchId: string }) {
  const { t, i18n } = useTranslation();
  const settings = useGetBranchSettings({ branch_id: branchId });
  const orgId = useOrgId();
  const discounts = useListDiscounts({ org_id: orgId ?? "" }, { query: { enabled: !!orgId } });
  const [busy, setBusy] = useState(false);
  // Inline form, no dialog to close: the Save button itself answers "did it save?".
  const saveRef = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState(0);
  const [failed, setFailed] = useState(0);
  usePop(saveRef, saved);
  useShake(saveRef, failed);

  const schema = useMemo(
    () =>
      z.object({
        in_mall_enabled: z.boolean(),
        outside_enabled: z.boolean(),
        umbrella_enabled: z.boolean(),
        pickup_enabled: z.boolean(),
        in_mall_open_time: z.string().nullable(),
        in_mall_close_time: z.string().nullable(),
        outside_open_time: z.string().nullable(),
        outside_close_time: z.string().nullable(),
        umbrella_open_time: z.string().nullable(),
        umbrella_close_time: z.string().nullable(),
        pickup_open_time: z.string().nullable(),
        pickup_close_time: z.string().nullable(),
        in_mall_fee: z.coerce.number<number>().min(0, t("delivery.errFeeNonNeg", "Fee cannot be negative")),
        umbrella_fee: z.coerce.number<number>().min(0, t("delivery.errFeeNonNeg", "Fee cannot be negative")),
        pickup_fee: z.coerce.number<number>().min(0, t("delivery.errFeeNonNeg", "Fee cannot be negative")),
        prep_time_minutes: z.coerce.number<number>().int().min(0, t("delivery.errPrepNonNeg", "Prep time cannot be negative")),
        max_road_distance_meters: z.coerce
          .number<number>()
          .gt(0, t("delivery.errDistancePositive", "Distance must be greater than 0"))
          .optional(),
        in_mall_discount_id: z.string().nullable(),
        outside_discount_id: z.string().nullable(),
        umbrella_discount_id: z.string().nullable(),
        pickup_discount_id: z.string().nullable(),
        otp_required: z.boolean(),
        in_mall_require_location: z.boolean(),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      in_mall_enabled: false,
      outside_enabled: false,
      umbrella_enabled: false,
      pickup_enabled: false,
      in_mall_open_time: null,
      in_mall_close_time: null,
      outside_open_time: null,
      outside_close_time: null,
      umbrella_open_time: null,
      umbrella_close_time: null,
      pickup_open_time: null,
      pickup_close_time: null,
      in_mall_fee: 0,
      umbrella_fee: 0,
      pickup_fee: 0,
      prep_time_minutes: 0,
      max_road_distance_meters: undefined,
      in_mall_discount_id: null,
      outside_discount_id: null,
      umbrella_discount_id: null,
      pickup_discount_id: null,
      otp_required: true,
      in_mall_require_location: true,
    },
  });

  useEffect(() => {
    const s = settings.data;
    if (s) {
      form.reset({
        in_mall_enabled: s.in_mall_enabled,
        outside_enabled: s.outside_enabled,
        umbrella_enabled: s.umbrella_enabled,
        pickup_enabled: s.pickup_enabled,
        in_mall_open_time: s.in_mall_open_time ?? null,
        in_mall_close_time: s.in_mall_close_time ?? null,
        outside_open_time: s.outside_open_time ?? null,
        outside_close_time: s.outside_close_time ?? null,
        umbrella_open_time: s.umbrella_open_time ?? null,
        umbrella_close_time: s.umbrella_close_time ?? null,
        pickup_open_time: s.pickup_open_time ?? null,
        pickup_close_time: s.pickup_close_time ?? null,
        in_mall_fee: piastresToEgp(s.in_mall_fee),
        umbrella_fee: piastresToEgp(s.umbrella_fee),
        pickup_fee: piastresToEgp(s.pickup_fee),
        prep_time_minutes: s.prep_time_minutes,
        max_road_distance_meters: s.max_road_distance_meters ?? undefined,
        in_mall_discount_id: s.in_mall_discount_id ?? null,
        outside_discount_id: s.outside_discount_id ?? null,
        umbrella_discount_id: s.umbrella_discount_id ?? null,
        pickup_discount_id: s.pickup_discount_id ?? null,
        otp_required: s.otp_required,
        in_mall_require_location: s.in_mall_require_location,
      });
    }
  }, [settings.data, form]);

  const inMallEnabled = form.watch("in_mall_enabled");
  const outsideEnabled = form.watch("outside_enabled");
  const umbrellaEnabled = form.watch("umbrella_enabled");
  const pickupEnabled = form.watch("pickup_enabled");

  const submit = async (v: Values) => {
    // EVERY field of the input, by type (`Required`): the PUT upserts every
    // column and reads an absent one as cleared, so a field this form does not
    // show is sent back as it was read. A new server field fails the typecheck
    // here until it is forwarded (sweep CUST-D6: auto_reject_minutes, unsent,
    // switched the branch's auto-reject sweep off on every save).
    const payload: Required<BranchSettingsInput> = {
      branch_id: branchId,
      auto_reject_minutes: settings.data?.auto_reject_minutes ?? null,
      in_mall_enabled: v.in_mall_enabled,
      outside_enabled: v.outside_enabled,
      umbrella_enabled: v.umbrella_enabled,
      pickup_enabled: v.pickup_enabled,
      in_mall_open_time: timeOrNull(v.in_mall_open_time),
      in_mall_close_time: timeOrNull(v.in_mall_close_time),
      outside_open_time: timeOrNull(v.outside_open_time),
      outside_close_time: timeOrNull(v.outside_close_time),
      umbrella_open_time: timeOrNull(v.umbrella_open_time),
      umbrella_close_time: timeOrNull(v.umbrella_close_time),
      pickup_open_time: timeOrNull(v.pickup_open_time),
      pickup_close_time: timeOrNull(v.pickup_close_time),
      in_mall_fee: egpToPiastres(v.in_mall_fee),
      umbrella_fee: egpToPiastres(v.umbrella_fee),
      pickup_fee: egpToPiastres(v.pickup_fee),
      prep_time_minutes: v.prep_time_minutes,
      max_road_distance_meters: numOrNull(v.max_road_distance_meters),
      in_mall_discount_id: v.in_mall_discount_id,
      outside_discount_id: v.outside_discount_id,
      umbrella_discount_id: v.umbrella_discount_id,
      pickup_discount_id: v.pickup_discount_id,
      otp_required: v.otp_required,
      in_mall_require_location: v.in_mall_require_location,
    };
    setBusy(true);
    try {
      await putBranchSettings(payload);
      toast.success(t("delivery.branchSettingsSaved", "Branch delivery settings saved"));
      setSaved((n) => n + 1);
      void invalidateBranchSettings();
    } catch (e) {
      toast.error(getErrorMessage(e));
      setFailed((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const discountOptions = discounts.data ?? [];
  // The stored value (`rateOf`): `value` is the legacy integer spelling, so
  // 12.5% used to read as 13% (sweep WEB-U12).
  const valueLabel = (d: (typeof discountOptions)[number]) =>
    d.dtype === "percentage" ? fmtPercent(rateOf(d)) : fmtMoney(rateOf(d));
  const discountField = (
    name: "in_mall_discount_id" | "outside_discount_id" | "umbrella_discount_id" | "pickup_discount_id",
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t("delivery.channelDiscount", "Discount")}</FormLabel>
          <Select
            value={field.value ?? NO_DISCOUNT}
            onValueChange={(v) => field.onChange(v === NO_DISCOUNT ? null : v)}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("delivery.noDiscount", "No discount")} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value={NO_DISCOUNT}>{t("delivery.noDiscount", "No discount")}</SelectItem>
              {discountOptions.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {getTranslatedName(d, i18n.language)} · {valueLabel(d)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormDescription>
            {t("delivery.channelDiscountHint", "Applied to the item subtotal at checkout — the delivery fee is always charged in full.")}
          </FormDescription>
        </FormItem>
      )}
    />
  );

  if (settings.isLoading) {
    return (
      <div className="space-y-3" aria-busy>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[72px] w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (settings.isError) {
    return (
      <ErrorState
        title={t("delivery.settingsLoadFailed", "Couldn't load this branch's delivery settings")}
        message={getErrorMessage(settings.error)}
        onRetry={() => void settings.refetch()}
        retrying={settings.isFetching}
      />
    );
  }

  return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-3">
            {/* In-mall channel */}
            <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
              <FormField control={form.control} name="in_mall_enabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Store className="size-4 text-muted-foreground" />
                    <div>
                      <FormLabel>{t("delivery.inMall", "In-mall delivery")}</FormLabel>
                      <p className="text-xs text-muted-foreground">{t("delivery.inMallHint", "Orders delivered within the mall.")}</p>
                    </div>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
              <Presence show={inMallEnabled} initial={false}>
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField control={form.control} name="in_mall_open_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.openTime", "Opens")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="in_mall_close_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.closeTime", "Closes")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid items-start gap-3 sm:grid-cols-2">
                  <FormField control={form.control} name="in_mall_fee" render={({ field }) => (
                    <FormItem><FormLabel>{t("delivery.inMallFee", "In-mall fee (EGP)")}</FormLabel><FormControl><Input type="number" step="any" min="0" {...field} className="font-mono" /></FormControl><FormMessage /></FormItem>
                  )} />
                  {discountField("in_mall_discount_id")}
                  </div>
                  <FormField control={form.control} name="in_mall_require_location" render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 p-3">
                      <div className="flex items-center gap-3">
                        <MapPin className="size-4 text-muted-foreground" />
                        <div>
                          <FormLabel>{t("delivery.inMallRequireLocation", "Require GPS location")}</FormLabel>
                          <p className="text-xs text-muted-foreground">
                            {t(
                              "delivery.inMallRequireLocationHint",
                              "Customers must share their device location to confirm they're at the branch before ordering. Turn off if indoor GPS is unreliable (shop, floor, and unit are always required).",
                            )}
                          </p>
                        </div>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                </div>
              </Presence>
            </div>

            {/* Outside channel */}
            <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
              <FormField control={form.control} name="outside_enabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Bike className="size-4 text-muted-foreground" />
                    <div>
                      <FormLabel>{t("delivery.outside", "Outside delivery")}</FormLabel>
                      <p className="text-xs text-muted-foreground">{t("delivery.outsideHint", "Road-distance delivery to customers outside the mall.")}</p>
                    </div>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
              <Presence show={outsideEnabled} initial={false}>
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField control={form.control} name="outside_open_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.openTime", "Opens")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="outside_close_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.closeTime", "Closes")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="max_road_distance_meters" render={({ field }) => (
                    <FormItem><FormLabel>{t("delivery.maxRoadDistance", "Max road distance (meters)")}</FormLabel><FormControl><Input type="number" step="1" min="0" {...field} value={field.value ?? ""} className="font-mono" /></FormControl><FormMessage /></FormItem>
                  )} />
                  {discountField("outside_discount_id")}
                </div>
              </Presence>
            </div>

            {/* Umbrella channel — beach umbrella / sunbed delivery, flat fee, no map */}
            <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
              <FormField control={form.control} name="umbrella_enabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Umbrella className="size-4 text-muted-foreground" />
                    <div>
                      <FormLabel>{t("delivery.umbrella", "Umbrella delivery")}</FormLabel>
                      <p className="text-xs text-muted-foreground">{t("delivery.umbrellaHint", "Delivered to a beach umbrella or sunbed number for a flat fee.")}</p>
                    </div>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
              <Presence show={umbrellaEnabled} initial={false}>
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField control={form.control} name="umbrella_open_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.openTime", "Opens")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="umbrella_close_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.closeTime", "Closes")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid items-start gap-3 sm:grid-cols-2">
                  <FormField control={form.control} name="umbrella_fee" render={({ field }) => (
                    <FormItem><FormLabel>{t("delivery.umbrellaFee", "Umbrella fee (EGP)")}</FormLabel><FormControl><Input type="number" step="any" min="0" {...field} className="font-mono" /></FormControl><FormMessage /></FormItem>
                  )} />
                  {discountField("umbrella_discount_id")}
                  </div>
                </div>
              </Presence>
            </div>

            {/* Pickup channel — self-collect at the counter, flat fee (default free) */}
            <div className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
              <FormField control={form.control} name="pickup_enabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <ShoppingBag className="size-4 text-muted-foreground" />
                    <div>
                      <FormLabel>{t("delivery.pickup", "Pickup")}</FormLabel>
                      <p className="text-xs text-muted-foreground">{t("delivery.pickupHint", "Customers collect their order at the branch counter. Fee defaults to free.")}</p>
                    </div>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
              <Presence show={pickupEnabled} initial={false}>
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField control={form.control} name="pickup_open_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.openTime", "Opens")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="pickup_close_time" render={({ field }) => (
                      <FormItem><FormLabel>{t("delivery.closeTime", "Closes")}</FormLabel><FormControl><TimePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid items-start gap-3 sm:grid-cols-2">
                  <FormField control={form.control} name="pickup_fee" render={({ field }) => (
                    <FormItem><FormLabel>{t("delivery.pickupFee", "Pickup fee (EGP)")}</FormLabel><FormControl><Input type="number" step="any" min="0" {...field} className="font-mono" /></FormControl><FormDescription>{t("delivery.pickupFeeHint", "Leave at 0 for free pickup.")}</FormDescription><FormMessage /></FormItem>
                  )} />
                  {discountField("pickup_discount_id")}
                  </div>
                </div>
              </Presence>
            </div>

            {/* Customer verification */}
            <div className="rounded-2xl border bg-card p-4 sm:p-5">
              <FormField control={form.control} name="otp_required" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="size-4 text-muted-foreground" />
                    <div>
                      <FormLabel>{t("delivery.otpRequired", "Require OTP verification")}</FormLabel>
                      <p className="text-xs text-muted-foreground">
                        {t(
                          "delivery.otpRequiredHint",
                          "Customers verify their phone with a one-time code before ordering. Turn off to let them order without OTP (faster, but unverified).",
                        )}
                      </p>
                    </div>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="prep_time_minutes" render={({ field }) => (
              <FormItem className="rounded-2xl border bg-card p-4 sm:p-5">
                <FormLabel>{t("delivery.prepTime", "Prep time (minutes)")}</FormLabel>
                <FormControl><Input type="number" step="1" min="0" {...field} className="font-mono w-40" /></FormControl>
                <FormDescription>{t("delivery.prepTimeHint", "Added to the delivery ETA quoted to the customer.")}</FormDescription>
                <FormMessage />
              </FormItem>
            )} />

            <div className="flex justify-end pt-1">
              <Button ref={saveRef} type="submit" loading={busy} disabled={settings.isLoading}>{t("common.save", "Save")}</Button>
            </div>
          </form>
        </Form>
  );
}

export function DeliverySettingsPage() {
  const { t } = useTranslation();
  const scope = useScope();
  const branchId = scope.branchId;

  return (
    <div className="space-y-3">
      <PaneHeader
        title={t("delivery.settingsTitle", "Delivery settings")}
        description={t("delivery.settingsSubtitle", "Configure per-branch delivery channels, windows, and fees.")}
      />
      <ChannelPricesSection />
      {branchId ? (
        <BranchSettingsCard key={branchId} branchId={branchId} />
      ) : (
        <EmptyState
          icon={Store}
          title={t("delivery.pickBranch", "Select a branch in the top bar to manage its delivery settings")}
        />
      )}
    </div>
  );
}
