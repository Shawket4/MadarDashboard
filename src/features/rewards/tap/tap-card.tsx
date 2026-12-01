/**
 * "Tap to identify" on Rewards › Programme › Join codes: a branch's NFC stands.
 *
 * A customer taps a plain NFC tag at the counter and the till shows their
 * card; the teller accepts or ignores it. The tap only identifies, it never
 * adds points. This card is where the owner or a manager switches it on for a
 * branch and gets what goes on the tag: each stand's address, and the same
 * address as a printable code for phones without NFC.
 *
 * - Shown to who holds `loyalty.tap.manage`, and to nobody else: without it
 *   the card is not rendered and asks the server nothing.
 * - A stand belongs to a branch, so "All branches" shows one line asking for a
 *   branch. The branch is the header's, as for the sign-up code beside it.
 * - Switching off keeps the stands (the server does), so the tags already
 *   written work again when it is switched back on; they are out of sight
 *   while it is off.
 * - A stand's code is made when asked for (`useQrDialog`), never with the page.
 */
import { useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Plus, QrCode, RefreshCw, Trash2 } from "lucide-react";

import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { loyaltyTapStandQr } from "@/data/api/generated/api";
import type { TapStand } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useCan } from "@/data/authz/use-authz";
import { useDevices } from "@/features/devices/api";
import { CopyLinkButton, UrlText } from "@/features/qr/codes-section";
import { useQrDialog } from "@/features/qr/qr-dialog";
import { Cap } from "@/generated/capabilities";

import { useTapActions, useTapSettings, type TapActions } from "./use-tap";
import {
  EVERY_TILL,
  STAND_NAME_MAX,
  standNameSchema,
  tillDeviceId,
  tillOptions,
  type StandNameInput,
  type StandNameValues,
} from "./util";

export function TapCard({
  branchId,
}: {
  /** The header's branch, or null in "All branches". */
  branchId: string | null;
}) {
  const { t } = useTranslation();
  const can = useCan(Cap.loyaltyTapManage);
  if (!can) return null;

  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-4 p-4">
        {/* Keyed on the branch: another branch's stands never stay on screen. */}
        {branchId ? (
          <BranchTaps key={branchId} branchId={branchId} />
        ) : (
          <>
            <Intro />
            <p className="text-sm text-muted-foreground">
              {t("rewards.tap.pickBranch", "Pick a branch in the header to set up its tap stands.")}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** What it is, in one sentence. The switch sits beside it when there is a branch. */
function Intro({ switchId }: { switchId?: string }) {
  const { t } = useTranslation();
  const title = t("rewards.tap.title", "Tap to identify");
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      {switchId ? (
        <Label htmlFor={switchId} className="text-sm font-semibold">
          {title}
        </Label>
      ) : (
        <h3 className="text-sm font-semibold">{title}</h3>
      )}
      <p className="text-xs text-muted-foreground">
        {t(
          "rewards.tap.hint",
          "Customers tap an NFC tag at the counter and the till shows their card. A tap never adds points.",
        )}
      </p>
    </div>
  );
}

function BranchTaps({ branchId }: { branchId: string }) {
  const { t } = useTranslation();
  const switchId = useId();
  const settings = useTapSettings(branchId);
  const actions = useTapActions(branchId);
  const data = settings.data;

  if (!data) {
    return (
      <>
        <Intro />
        {settings.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="status" className="min-w-0 flex-1 text-sm text-destructive">
              {getErrorMessage(settings.error)}
            </p>
            <Button variant="outline" size="sm" onClick={() => void settings.refetch()}>
              {t("common.retry", "Retry")}
            </Button>
          </div>
        ) : (
          <Skeleton className="h-9 w-full" />
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex items-start gap-4">
        <Intro switchId={switchId} />
        <Switch
          id={switchId}
          className="mt-0.5"
          checked={data.enabled}
          disabled={actions.busy}
          onCheckedChange={(enabled) => actions.put.mutate({ data: { branch_id: branchId, enabled } })}
        />
      </div>

      {data.enabled ? (
        <>
          {data.stands.length ? (
            <ul className="flex flex-col gap-3">
              {data.stands.map((stand) => (
                <StandRow key={stand.id} stand={stand} branchId={branchId} actions={actions} />
              ))}
            </ul>
          ) : null}
          <AddStand branchId={branchId} actions={actions} />
          <p className="text-xs text-muted-foreground">
            {t(
              "rewards.tap.advice",
              "Write the address to a plain NFC tag with any tag-writer app, then lock the tag so nobody can rewrite it. Print the code beside it for phones without NFC.",
            )}
          </p>
        </>
      ) : null}
    </>
  );
}

function StandRow({ stand, branchId, actions }: { stand: TapStand; branchId: string; actions: TapActions }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const nameId = useId();
  const errorId = useId();
  const devices = useDevices(branchId);
  const tills = tillOptions(devices.data);
  // A stand still set to a till that has since been retired: say so, rather
  // than show an empty picker.
  const gone = !!stand.device_id && !devices.isLoading && !tills.some((d) => d.id === stand.device_id);

  // `values`: the name follows the server's after every answer, so a saved
  // rename is no longer "changed".
  const form = useForm<StandNameInput, unknown, StandNameValues>({
    resolver: zodResolver(standNameSchema),
    values: { name: stand.name },
  });
  const nameError = form.formState.errors.name;

  const qr = useQrDialog({
    id: "loyalty_tap",
    // The address is part of what the code is: a new address is a new code.
    scope: [stand.id, stand.url],
    fetch: (params) => loyaltyTapStandQr(stand.id, params),
    title: t("rewards.tap.codeTitle", { name: stand.name, defaultValue: "Tap stand: {{name}}" }),
  });

  const renew = async () => {
    const ok = await confirm({
      title: t("rewards.tap.renewTitle", { name: stand.name, defaultValue: "Give “{{name}}” a new address?" }),
      description: t(
        "rewards.tap.renewBody",
        "The printed tag and code for this stand stop working at once. You will need to write the tag again and print the new code.",
      ),
      confirmLabel: t("rewards.tap.renew", "New address"),
      destructive: true,
    });
    if (ok) actions.renew.mutate({ id: stand.id });
  };

  const remove = async () => {
    const ok = await confirm({
      title: t("rewards.tap.removeTitle", { name: stand.name, defaultValue: "Remove “{{name}}”?" }),
      description: t("rewards.tap.removeBody", "The printed tag and code for this stand stop working at once."),
      confirmLabel: t("common.remove", "Remove"),
      destructive: true,
    });
    if (ok) actions.remove.mutate({ id: stand.id });
  };

  return (
    <li className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <form
          noValidate
          className="flex flex-col gap-1.5"
          onSubmit={form.handleSubmit(({ name }) => actions.update.mutate({ id: stand.id, data: { name } }))}
        >
          <Label htmlFor={nameId} className="text-xs text-muted-foreground">
            {t("rewards.tap.standName", "Stand name")}
          </Label>
          <div className="flex gap-2">
            <Input
              id={nameId}
              maxLength={STAND_NAME_MAX}
              autoComplete="off"
              aria-invalid={!!nameError}
              aria-describedby={nameError ? errorId : undefined}
              {...form.register("name")}
            />
            {form.formState.isDirty ? (
              <Button type="submit" variant="outline" disabled={actions.busy}>
                {t("common.save", "Save")}
              </Button>
            ) : null}
          </div>
          {nameError ? (
            <p id={errorId} className="text-xs text-destructive">
              {t("rewards.tap.nameRequired", "Give the stand a name.")}
            </p>
          ) : null}
        </form>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">{t("rewards.tap.till", "Till it rings")}</span>
          <Select
            value={stand.device_id ?? EVERY_TILL}
            disabled={actions.busy || devices.isLoading}
            // Always sent, `null` for every till: a field left out means "no change".
            onValueChange={(v) => actions.update.mutate({ id: stand.id, data: { device_id: tillDeviceId(v) } })}
          >
            <SelectTrigger className="w-full" aria-label={t("rewards.tap.till", "Till it rings")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={EVERY_TILL}>{t("rewards.tap.everyTill", "Every till")}</SelectItem>
              {tills.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.label}
                </SelectItem>
              ))}
              {gone && stand.device_id ? (
                <SelectItem value={stand.device_id} disabled>
                  {t("rewards.tap.tillGone", "A till that was retired")}
                </SelectItem>
              ) : null}
            </SelectContent>
          </Select>
          {gone ? (
            <p className="text-xs text-muted-foreground">
              {t("rewards.tap.tillGoneHint", "This stand's till was retired, so it rings nothing. Pick another till.")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">{t("rewards.tap.address", "Address")}</span>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <UrlText url={stand.url} className="min-w-0 flex-1 rounded-lg bg-muted px-2 py-1.5 text-xs" />
          <CopyLinkButton url={stand.url} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={qr.show} disabled={qr.loading}>
          {qr.loading ? <Spinner /> : <QrCode className="size-4" />}
          {t("rewards.tap.code", "Printable code")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => void renew()} disabled={actions.busy}>
          <RefreshCw className="size-4" />
          {t("rewards.tap.renew", "New address")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => void remove()} disabled={actions.busy}>
          <Trash2 className="size-4" />
          {t("common.remove", "Remove")}
        </Button>
      </div>
      {qr.dialog}
    </li>
  );
}

/** A second counter: a name is all it needs; it rings every till until one is picked. */
function AddStand({ branchId, actions }: { branchId: string; actions: TapActions }) {
  const { t } = useTranslation();
  const errorId = useId();
  const form = useForm<StandNameInput, unknown, StandNameValues>({
    resolver: zodResolver(standNameSchema),
    defaultValues: { name: "" },
  });
  const nameError = form.formState.errors.name;

  return (
    <form
      noValidate
      className="flex flex-col gap-1.5"
      onSubmit={form.handleSubmit(({ name }) =>
        actions.create.mutate({ data: { branch_id: branchId, name } }, { onSuccess: () => form.reset({ name: "" }) }),
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          className="sm:max-w-64"
          maxLength={STAND_NAME_MAX}
          autoComplete="off"
          placeholder={t("rewards.tap.newStandPlaceholder", "Second counter")}
          aria-label={t("rewards.tap.newStandName", "New stand's name")}
          aria-invalid={!!nameError}
          aria-describedby={nameError ? errorId : undefined}
          {...form.register("name")}
        />
        <Button type="submit" variant="outline" disabled={actions.busy}>
          <Plus className="size-4" />
          {t("rewards.tap.add", "Add a stand")}
        </Button>
      </div>
      {nameError ? (
        <p id={errorId} className="text-xs text-destructive">
          {t("rewards.tap.nameRequired", "Give the stand a name.")}
        </p>
      ) : null}
    </form>
  );
}
