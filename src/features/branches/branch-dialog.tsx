import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Factory, MapPin, Printer, Store, Warehouse } from "lucide-react";

import { APP_TZ } from "@/data/config/constants";
import { useAppStore } from "@/data/stores/app.store";
import { useAuthStore } from "@/data/stores/auth.store";
import { useCurrentOrg, useOrgModules } from "@/hooks/use-org-modules";
import { useHasFeature } from "@/hooks/use-plan";
import { toast } from "@/components/ui/toast";
import { z } from "zod";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { egpToPiastres, piastresToEgp } from "@/lib/format";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INHERIT_ZONE, TimezoneSelect } from "@/components/app/timezone-select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { createBranch, patchBranch } from "@/data/api/generated/api";
import type { Branch, BranchKind, ServePick, UpdateBranchRequest } from "@/data/api/generated/models";
import { SegmentedControl } from "@/components/app/segmented-control";
import { getErrorMessage } from "@/data/api/errors";
import { invalidateBranches } from "./util";
import { SERVE_PICKS, businessServePick, servePickHint, servePickLabel } from "@/features/serve-pick/util";

import { MAX_PERCENT, fractionToPercent, percentToFraction } from "@/features/orgs/tax-rate";
const numOrNull = (v: number | undefined) => (v === undefined || Number.isNaN(v) ? null : v);

/**
 * A new branch starts on the business's own zone: the scope's (the org's on
 * "All branches"; `useSyncTimezone`), else Madar's default. Never a zone written
 * here: a second branch of a Dubai business is in Dubai until the owner says not.
 */
const newBranchZone = () => useAppStore.getState().activeTimezone || APP_TZ;

interface Props {
  orgId: string;
  branch: Branch | null;
  /** What a NEW location is; an existing one carries its own kind. */
  defaultKind?: BranchKind;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

// The order flow's late threshold as madar-shared's `madar-flow` defines it
// (`late::{MIN,MAX,DEFAULT}_LATE_AFTER_MINUTES`). The server enforces the range;
// replace these with `rules.flow_late_bounds()` once the vendored wasm carries
// the flow rules (the first madar-shared tag with madar-flow).
const ORDER_FLOW_LATE_MIN = 1;
const ORDER_FLOW_LATE_MAX = 240;
const ORDER_FLOW_LATE_DEFAULT = 10;

export function BranchDialog({ orgId, branch, defaultKind = "branch", open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const editing = !!branch;
  const [busy, setBusy] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        kind: z.enum(["branch", "warehouse", "factory"]),
        name: z.string().min(1, t("common.requiredField", "This field is required")),
        phone: z.string().optional(),
        address: z.string().optional(),
        timezone: z.string().min(1, t("common.requiredField", "This field is required")),
        is_active: z.boolean(),
        printer_brand: z.enum(["none", "star", "epson"]),
        printer_ip: z.string().optional(),
        printer_port: z.coerce.number<number>().optional(),
        latitude: z.coerce.number<number>().optional(),
        longitude: z.coerce.number<number>().optional(),
        geo_radius_meters: z.coerce.number<number>().optional(),
        // Off = inherit the organisation. The fields below only mean anything
        // when this is on, and are sent as explicit nulls when it is off — a
        // branch must be able to go BACK to inheriting, which is why the API
        // distinguishes "absent" from "null".
        tax_override: z.boolean(),
        tax_rate: z.coerce.number<number>().min(0).max(MAX_PERCENT).optional(),
        tax_inclusive: z.boolean(),
        service_charge_rate: z.coerce.number<number>().min(0).max(MAX_PERCENT).optional(),
        service_charge_taxable: z.boolean(),
        // Tills (TILLS_CONTRACT §2.5): open bills turn "old" after N hours; the drawer float the Z report suggests keeping.
        old_bill_hours: z.coerce.number<number>().int().min(1).max(168),
        standard_float: z.coerce.number<number>().min(0).optional(),
        // When tills here ask "Who's serving?" (attribution only): the
        // branch's own rule, or "inherit" to follow the business's (sent as
        // an explicit null, which is how a branch goes back to it).
        serve_pick: z.enum(["inherit", "off", "at_charge", "at_handover"]),
        // The order flow (paid, preparing, ready, handed over): the branch's
        // switch, the receipt's tracking QR (its own switch under it) and the
        // minutes before a waiting order shows as late. Blank minutes = the
        // default. The server (madar-flow's `late` rule) is the authority on
        // the range; these bounds only say so before the round trip.
        order_flow_enabled: z.boolean(),
        order_flow_receipt_qr: z.boolean(),
        order_flow_late_minutes: z.preprocess(
          (v) => (v === "" || v == null ? undefined : v),
          z.coerce.number<number>().int().min(ORDER_FLOW_LATE_MIN).max(ORDER_FLOW_LATE_MAX).optional(),
        ),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: "branch", name: "", phone: "", address: "", timezone: newBranchZone(), is_active: true,
      printer_brand: "none", printer_ip: "", printer_port: 9100,
      latitude: undefined, longitude: undefined, geo_radius_meters: 200,
      tax_override: false, tax_rate: 0, tax_inclusive: false,
      service_charge_rate: 0, service_charge_taxable: true,
      old_bill_hours: 3, standard_float: undefined, serve_pick: "inherit",
      order_flow_enabled: false, order_flow_receipt_qr: false, order_flow_late_minutes: undefined,
    },
  });
  const printerBrand = form.watch("printer_brand");
  const orderFlowOn = form.watch("order_flow_enabled");
  const taxOverride = form.watch("tax_override");
  // A warehouse holds stock and never sells: no till, printer or tax settings.
  // A warehouse and a factory only hold stock: no tills, devices or menu.
  const isWarehouse = form.watch("kind") !== "branch";
  const isFactory = form.watch("kind") === "factory";
  const isSuperAdmin = useAuthStore((s) => s.user?.role) === "super_admin";
  const taxShown = isSuperAdmin && !isWarehouse;
  // Dawam is on as its pages are (nav: module + feature): the plan has it (or an add-on) AND the module is switched on.
  const hasDawam = useHasFeature("dawam");
  const modules = useOrgModules();
  const dawamOn = hasDawam && modules.includes("dawam");
  // The business's rule, for "Same as the business (…)" and the hint. Unknown
  // to someone who can't read the organisation, unless this branch follows it.
  const org = useCurrentOrg();
  // "Same as the business": offered when the server says which branches follow it (and for a new branch),
  // naming the business's zone when known (an inheriting branch's effective zone IS the business's).
  const businessZone = branch?.timezone_own === null ? branch.timezone : org?.timezone;
  const zoneInherit =
    !branch || branch.timezone_own !== undefined
      ? {
          label: businessZone
            ? t("branches.zoneInheritNamed", { zone: businessZone, defaultValue: "Same as the business ({{zone}})" })
            : t("branches.zoneInherit", "Same as the business"),
        }
      : undefined;
  const businessRule = businessServePick(org, branch);
  const servePick = form.watch("serve_pick");
  const effectiveServePick: ServePick | undefined = servePick === "inherit" ? businessRule : servePick;

  useEffect(() => {
    if (open) {
      form.reset({
        kind: branch?.kind ?? defaultKind,
        name: branch?.name ?? "",
        phone: branch?.phone ?? "",
        address: branch?.address ?? "",
        // A branch that follows the business's zone (the server says so with `timezone_own: null`;
        // an older server omits it) shows "Same as the business" (FDASH-U7).
        timezone: branch ? (branch.timezone_own === null ? INHERIT_ZONE : branch.timezone) : newBranchZone(),
        is_active: branch?.is_active ?? true,
        printer_brand: (branch?.printer_brand as "star" | "epson") ?? "none",
        printer_ip: branch?.printer_ip ?? "",
        printer_port: branch?.printer_port ?? 9100,
        latitude: branch?.latitude ?? undefined,
        longitude: branch?.longitude ?? undefined,
        geo_radius_meters: branch?.geo_radius_meters ?? 200,
        // Any override present means this branch has opted out of the org's
        // policy; the switch reflects that rather than being stored separately.
        tax_override:
          branch?.tax_rate != null ||
          branch?.tax_inclusive != null ||
          branch?.service_charge_rate != null ||
          branch?.service_charge_taxable != null,
        tax_rate: fractionToPercent(branch?.tax_rate),
        tax_inclusive: branch?.tax_inclusive ?? false,
        service_charge_rate: fractionToPercent(branch?.service_charge_rate),
        service_charge_taxable: branch?.service_charge_taxable ?? true,
        old_bill_hours: branch?.old_bill_hours ?? 3,
        standard_float: branch?.standard_float == null ? undefined : piastresToEgp(branch.standard_float),
        serve_pick: branch?.serve_pick ?? "inherit",
        order_flow_enabled: branch?.order_flow_enabled ?? false,
        order_flow_receipt_qr: branch?.order_flow_receipt_qr ?? false,
        order_flow_late_minutes: branch?.order_flow_late_minutes ?? undefined,
      });
    }
  }, [open, branch, defaultKind, form]);

  // The server's override is per field (COALESCE(branch, org) each): the parts
  // a branch leaves to the business show the business's figures, so turning
  // the override on, or saving one that is partly set, keeps them instead of
  // filling in "exclusive, no service charge" (WEB-U9). Only fields nobody has
  // touched yet, so a late-loading organisation never overwrites typing.
  useEffect(() => {
    if (!open || !org) return;
    const fill = (name: "tax_rate" | "tax_inclusive" | "service_charge_rate" | "service_charge_taxable", value: number | boolean | undefined) => {
      if (value !== undefined && !form.getFieldState(name).isDirty) form.setValue(name, value);
    };
    const rate = (r: number | undefined) => (typeof r === "number" ? fractionToPercent(r) : undefined);
    if (branch?.tax_rate == null) fill("tax_rate", rate(org.tax_rate));
    if (branch?.tax_inclusive == null) fill("tax_inclusive", org.tax_inclusive);
    if (branch?.service_charge_rate == null) fill("service_charge_rate", rate(org.service_charge_rate));
    if (branch?.service_charge_taxable == null) fill("service_charge_taxable", org.service_charge_taxable);
  }, [open, org, branch, form]);

  /** What a save sends for the zone: nothing when unchanged; a new branch that follows sends none. */
  const zoneChange = (picked: string): { timezone?: string | null } => {
    if (!branch) return picked === INHERIT_ZONE ? {} : { timezone: picked };
    const own = branch.timezone_own === undefined ? branch.timezone : branch.timezone_own;
    if (picked === INHERIT_ZONE) return own === null || branch.timezone_own === undefined ? {} : { timezone: null };
    return picked === own ? {} : { timezone: picked };
  };

  const submit = async (v: Values) => {
    const hasPrinter = v.printer_brand !== "none";
    const base = {
      name: v.name,
      address: v.address || null,
      phone: v.phone || null,
      // `branch.timezone` is the EFFECTIVE zone (the business's for a branch that follows it): sending it
      // back on every save pinned the business's zone on such a branch. Only a change is sent: a zone of
      // its own, or an explicit null to follow the business again; absent leaves it as it is (FDASH-U7).
      ...zoneChange(v.timezone),
      printer_brand: hasPrinter ? (v.printer_brand as "star" | "epson") : null,
      printer_ip: hasPrinter ? (v.printer_ip || null) : null,
      printer_port: hasPrinter ? numOrNull(v.printer_port) : null,
      latitude: numOrNull(v.latitude),
      longitude: numOrNull(v.longitude),
      geo_radius_meters: numOrNull(v.geo_radius_meters),
      // Explicit nulls when the override is off: that is what returns the
      // branch to inheriting, and it is why these are sent on every save
      // rather than only when set. Only by someone who sees the section
      // (super admin, a selling branch): anyone else leaves them as they are
      // (absent = unchanged), never refills a partial override (WEB-U9).
      ...(taxShown
        ? {
            tax_rate: v.tax_override ? percentToFraction(v.tax_rate) : null,
            tax_inclusive: v.tax_override ? v.tax_inclusive : null,
            service_charge_rate: v.tax_override ? percentToFraction(v.service_charge_rate) : null,
            service_charge_taxable: v.tax_override ? v.service_charge_taxable : null,
          }
        : {}),
    };
    // The old `pick_teller_at_checkout` is never sent: the server reads it only from older dashboards.
    const tills: Pick<UpdateBranchRequest, "old_bill_hours" | "standard_float" | "serve_pick" | "order_flow_enabled" | "order_flow_receipt_qr" | "order_flow_late_minutes"> = {
      old_bill_hours: v.old_bill_hours,
      standard_float: v.standard_float == null || Number.isNaN(v.standard_float) ? null : egpToPiastres(v.standard_float),
      serve_pick: v.serve_pick === "inherit" ? null : v.serve_pick,
      order_flow_enabled: v.order_flow_enabled,
      order_flow_receipt_qr: v.order_flow_receipt_qr,
      // An explicit null returns the branch to the default; blank means that.
      order_flow_late_minutes: v.order_flow_late_minutes == null || Number.isNaN(v.order_flow_late_minutes) ? null : v.order_flow_late_minutes,
    };
    setBusy(true);
    try {
      if (branch) await patchBranch(branch.id, { ...base, ...tills, is_active: v.is_active, ...(v.kind !== branch.kind ? { kind: v.kind } : {}) });
      else {
        // Create doesn't take the till settings; PATCH them onto the new branch.
        // A new branch already follows the business: its own rule only when one was chosen.
        const created = await createBranch({ org_id: orgId, ...base, kind: v.kind });
        const { serve_pick, ...rest } = tills;
        if (v.kind === "branch") await patchBranch(created.id, serve_pick == null ? rest : tills);
      }
      void invalidateBranches();
      toast.success(editing ? t("branches.updatedToast", "Branch updated") : v.kind === "factory" ? t("branches.factoryCreatedToast", "Factory created") : v.kind === "warehouse" ? t("branches.warehouseCreatedToast", "Warehouse created") : t("branches.createdToast", "Branch created"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? isFactory ? t("branches.editFactoryTitle", "Edit factory") : isWarehouse ? t("branches.editWarehouseTitle", "Edit warehouse") : t("branches.editTitle", "Edit Branch")
              : isFactory ? t("branches.newFactoryTitle", "New factory") : isWarehouse ? t("branches.newWarehouseTitle", "New warehouse") : t("branches.newTitle", "New Branch")}
          </DialogTitle>
          <DialogDescription>{t("branches.subtitle", "Manage your branch locations and printer config")}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
            <FormField control={form.control} name="kind" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("branches.kind", "Type")}</FormLabel>
                <SegmentedControl<BranchKind>
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "branch", label: <span className="flex items-center gap-1.5"><Store className="size-3.5" />{t("branches.kindBranch", "Branch")}</span> },
                    { value: "warehouse", label: <span className="flex items-center gap-1.5"><Warehouse className="size-3.5" />{t("branches.kindWarehouse", "Warehouse")}</span> },
                    ...(modules.includes("factory") || branch?.kind === "factory"
                      ? [{ value: "factory" as const, label: <span className="flex items-center gap-1.5"><Factory className="size-3.5" />{t("branches.kindFactory", "Factory")}</span> }]
                      : []),
                  ]}
                />
                <p className="text-xs text-muted-foreground">
                  {field.value === "factory"
                    ? t("branches.kindFactoryHint", "Makes products and holds them as stock. It never sells: no tills, devices or menu.")
                    : field.value === "warehouse"
                    ? t("branches.kindWarehouseHint", "Holds stock and sends it to branches. It never sells: no tills, devices or menu.")
                    : t("branches.kindBranchHint", "Sells through tills and devices, and keeps its own stock.")}
                </p>
                {editing && branch && field.value !== branch.kind ? (
                  <p className="text-xs text-[color-mix(in_oklab,var(--color-warning)_50%,var(--color-foreground))]">
                    {field.value !== "branch"
                      ? t("branches.toWarehouseHint", "It must have no open tills, open orders or bills, and no paired devices. Its menu settings are kept for if you switch it back.")
                      : t("branches.toBranchHint", "Its stock stays. Set up its menu, tills and devices to start selling.")}
                  </p>
                ) : null}
              </FormItem>
            )} />
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>{isFactory ? t("branches.factoryName", "Factory name") : isWarehouse ? t("branches.warehouseName", "Warehouse name") : t("branches.branchName", "Branch Name")}</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="phone" render={({ field }) => (
                <FormItem><FormLabel>{t("branches.phone", "Phone")}</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="timezone" render={({ field }) => (
                <FormItem><FormLabel>{t("branches.timezone", "Timezone")}</FormLabel><FormControl><TimezoneSelect value={field.value} onChange={field.onChange} inherit={zoneInherit} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
            {isWarehouse ? null : <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="old_bill_hours" render={({ field }) => (
                <FormItem><FormLabel>{t("branches.oldBillHours", "Flag open bills as old after (hours)")}</FormLabel><FormControl><Input type="number" min={1} max={168} step={1} {...field} value={(field.value as number | undefined) ?? ""} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="standard_float" render={({ field }) => (
                <FormItem><FormLabel>{t("branches.standardFloat", "Standard drawer float")}</FormLabel><FormControl><Input type="number" min={0} step="0.01" {...field} value={(field.value as number | undefined) ?? ""} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>}
            {isWarehouse ? null : (
              <FormField control={form.control} name="serve_pick" render={({ field }) => (
                <FormItem className="rounded-lg bg-muted p-3">
                  <FormLabel className="font-normal">{t("servePick.title", "Who's serving?")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger className="bg-background"><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="inherit">
                        {businessRule
                          ? t("servePick.inherit", { rule: servePickLabel(t, businessRule), defaultValue: "Same as the business ({{rule}})" })
                          : t("servePick.inheritPlain", "Same as the business")}
                      </SelectItem>
                      {SERVE_PICKS.map((v) => (
                        <SelectItem key={v} value={v}>{servePickLabel(t, v)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs">
                    {effectiveServePick
                      ? servePickHint(t, effectiveServePick)
                      : t("servePick.inheritUnknownHint", "Tills here follow the business's rule.")}
                    {effectiveServePick === "at_handover" && !orderFlowOn ? (
                      <span className="text-[color-mix(in_oklab,var(--color-warning)_50%,var(--color-foreground))]">
                        {` ${t("servePick.flowOff", "The order flow is off here, so tills ask at Charge.")}`}
                      </span>
                    ) : null}
                    {dawamOn && effectiveServePick && effectiveServePick !== "off"
                      ? ` ${t("servePick.dawam", "People clocked in on Dawam come first.")}`
                      : null}
                  </FormDescription>
                </FormItem>
              )} />
            )}
            {isWarehouse ? null : (
              <div className="rounded-lg bg-muted p-3 space-y-3">
                <FormField control={form.control} name="order_flow_enabled" render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between gap-4">
                      <FormLabel className="font-normal">{t("branches.orderFlow", "Track orders until they are handed over")}</FormLabel>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </div>
                    <FormDescription className="text-xs">
                      {t("branches.orderFlowHint", "Every paid order stays on the till until someone hands it over, so none is forgotten in a rush. Tills on POS 0.21 or newer show it.")}
                    </FormDescription>
                  </FormItem>
                )} />
                {orderFlowOn ? (
                  <>
                    <FormField control={form.control} name="order_flow_receipt_qr" render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between gap-4">
                          <FormLabel className="font-normal">{t("branches.orderFlowQr", "Print a tracking QR on the receipt")}</FormLabel>
                          <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </div>
                        <FormDescription className="text-xs">
                          {t("branches.orderFlowQrHint", "The customer scans it to see when the order is ready. It works for a sale rung offline too.")}
                        </FormDescription>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="order_flow_late_minutes" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-normal">{t("branches.orderFlowLate", "Show an order as late after (minutes)")}</FormLabel>
                        <FormControl><Input type="number" min={ORDER_FLOW_LATE_MIN} max={ORDER_FLOW_LATE_MAX} step={1} placeholder={String(ORDER_FLOW_LATE_DEFAULT)} {...field} value={(field.value as number | undefined) ?? ""} /></FormControl>
                        <FormDescription className="text-xs">
                          {t("branches.orderFlowLateHint", "Leave it blank for {{minutes}} minutes.", { minutes: ORDER_FLOW_LATE_DEFAULT })}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </>
                ) : null}
              </div>
            )}
            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem><FormLabel>{t("branches.address", "Address")}</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem>
            )} />

            {isWarehouse ? null : <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center gap-2"><Printer className="size-3.5 text-muted-foreground" /><p className="text-sm font-semibold">{t("branches.printerConfig", "Printer Configuration")}</p></div>
              <FormField control={form.control} name="printer_brand" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("branches.printerBrand", "Printer Model")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="none">{t("branches.brands.none", "None (no printer)")}</SelectItem>
                      <SelectItem value="star">{t("branches.brands.star", "Star TSP100")}</SelectItem>
                      <SelectItem value="epson">{t("branches.brands.epson", "Epson TM-T88")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              {printerBrand !== "none" ? (
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={form.control} name="printer_ip" render={({ field }) => (
                    <FormItem><FormLabel>{t("branches.printerIp", "Printer IP")}</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="192.168.1.100" className="font-mono" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="printer_port" render={({ field }) => (
                    <FormItem><FormLabel>{t("branches.printerPort", "Port")}</FormLabel><FormControl><Input type="number" {...field} className="font-mono" /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
              ) : null}
            </div>}

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center gap-2"><MapPin className="size-3.5 text-muted-foreground" /><p className="text-sm font-semibold">{t("branches.location", "Location (geofencing)")}</p></div>
              <p className="text-xs text-muted-foreground">{t("branches.geoHint", "Optional. Used to auto-resolve which branch a device is at.")}</p>
              <div className="grid grid-cols-3 gap-3">
                <FormField control={form.control} name="latitude" render={({ field }) => (
                  <FormItem><FormLabel>{t("branches.latitude", "Latitude")}</FormLabel><FormControl><Input type="number" step="any" {...field} value={field.value ?? ""} className="font-mono" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="longitude" render={({ field }) => (
                  <FormItem><FormLabel>{t("branches.longitude", "Longitude")}</FormLabel><FormControl><Input type="number" step="any" {...field} value={field.value ?? ""} className="font-mono" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="geo_radius_meters" render={({ field }) => (
                  <FormItem><FormLabel>{t("branches.geoRadius", "Radius (m)")}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ""} className="font-mono" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
            </div>

            {/* Tax is not the shop's to choose.
                A rate is a legal fact about a jurisdiction and a registration,
                not a preference — so like the organisation's own tax settings,
                this is SUPER ADMIN ONLY. `/orgs` was already gated; this was
                not, which left the branch override as a way for an org admin to
                set the very rate the org page keeps out of their hands.

                Off, the branch follows its organisation — the right default and
                the one almost every branch wants. It exists at all because an
                org can trade across jurisdictions, and a branch in a free zone
                or another country cannot be made to charge its head office's
                rate. */}
            {isSuperAdmin && !isWarehouse ? (
              <>
              <FormField control={form.control} name="tax_override" render={({ field }) => (
                <FormItem className="rounded-lg bg-muted p-3">
                  <div className="flex items-center justify-between gap-4">
                    <FormLabel className="font-normal">
                      {t("branches.taxOverride", "This branch taxes differently")}
                    </FormLabel>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "branches.taxOverrideHint",
                      "Off, it follows the organisation's tax settings and changes to them apply here automatically.",
                    )}
                  </p>
                </FormItem>
              )} />

              {taxOverride ? (
                <div className="space-y-4 rounded-lg border border-border/70 p-3">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField control={form.control} name="tax_rate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("orgs.taxRate", "Tax rate (%)")}</FormLabel>
                        <FormControl><Input type="number" step="0.1" min="0" max={MAX_PERCENT} {...field} value={field.value ?? ""} className="font-mono" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="service_charge_rate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("orgs.serviceCharge", "Service charge (%)")}</FormLabel>
                        <FormControl><Input type="number" step="0.1" min="0" max={MAX_PERCENT} {...field} value={field.value ?? ""} className="font-mono" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="tax_inclusive" render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4">
                      <FormLabel className="font-normal">{t("orgs.taxInclusive", "Menu prices include tax")}</FormLabel>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="service_charge_taxable" render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4">
                      <FormLabel className="font-normal">{t("orgs.serviceChargeTaxable", "Tax the service charge")}</FormLabel>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                </div>
              ) : null}
              </>
            ) : null}

            {editing ? (
              <FormField control={form.control} name="is_active" render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg bg-muted p-3">
                  <div><FormLabel>{t("common.active", "Active")}</FormLabel><p className="text-xs text-muted-foreground">{t("branches.activeHint", "Inactive branches are hidden from the POS.")}</p></div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
              <Button type="submit" loading={busy}>{editing ? t("common.save", "Save") : t("common.create", "Create")}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
