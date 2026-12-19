/** Settings > Accounting > Books: start and lock dates, the fiscal year, and the poster (what has been booked, "Post now"). */
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { DateField } from "@/components/inputs/date-field";
import { useLang } from "@/components/inputs/use-lang";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { putAccountingSettings, runAccountingPoster } from "@/data/api/generated/api";
import type { AccountingSettings, UpdateAccountingSettings } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate, fmtDateTime, fmtNumber } from "@/lib/format";
import { accErrorMessage, invalidateAccounting } from "../accounts/lib";

export function BooksTab({ settings, canEdit }: { settings: AccountingSettings; canEdit: boolean }) {
  const { t } = useTranslation();
  const { lang } = useLang();
  const orgId = useOrgId() ?? "";
  const [start, setStart] = useState("");
  const [lock, setLock] = useState("");
  const [month, setMonth] = useState("1");
  const [busy, setBusy] = useState(false);
  const [posting, setPosting] = useState(false);
  const [result, setResult] = useState<{ entries_posted: number; unposted: number } | null>(null);

  useEffect(() => {
    setStart(settings.start_date ?? "");
    setLock(settings.lock_date ?? "");
    setMonth(String(settings.fiscal_year_start_month));
  }, [settings.start_date, settings.lock_date, settings.fiscal_year_start_month]);

  const months = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, i, 1))) })),
    [lang],
  );

  const firstTime = !settings.set_up;
  const changed = start !== (settings.start_date ?? "") || lock !== (settings.lock_date ?? "") || Number(month) !== settings.fiscal_year_start_month;
  const valid = start !== "";

  const save = async () => {
    if (!valid) return;
    const body: UpdateAccountingSettings = {};
    if (start !== (settings.start_date ?? "")) body.start_date = start;
    // null clears the lock; leaving it out keeps it.
    if (lock !== (settings.lock_date ?? "")) body.lock_date = lock === "" ? null : lock;
    if (Number(month) !== settings.fiscal_year_start_month) body.fiscal_year_start_month = Number(month);
    setBusy(true);
    try {
      await putAccountingSettings(orgId, body);
      await invalidateAccounting();
      toast.success(firstTime ? t("accounting.settings.started", "The books are open.") : t("accounting.toast.saved", "Saved."));
    } catch (e) {
      toast.error(accErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const postNow = async () => {
    setPosting(true);
    try {
      const r = await runAccountingPoster(orgId, {});
      setResult({ entries_posted: r.entries_posted, unposted: r.unposted });
      await invalidateAccounting();
      toast.success(t("accounting.settings.postResult", "{{posted}} entries posted, {{unposted}} not posted.", { posted: fmtNumber(r.entries_posted), unposted: fmtNumber(r.unposted) }));
    } catch (e) {
      toast.error(accErrorMessage(e));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-6 pt-6">
          {firstTime ? (
            <div className="space-y-1">
              <h3 className="text-base font-semibold">{t("accounting.settings.startBooks", "Start the books")}</h3>
              <p className="text-sm text-muted-foreground">
                {t("accounting.settings.startExplain", "Documents from this date on are posted automatically. Enter what you owned and owed on the day before as an opening balance entry in the journal.")}
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="acc-start">{t("accounting.settings.startDate", "Books start on")}</Label>
            <div className="w-56"><DateField id="acc-start" value={start} onChange={setStart} disabled={!canEdit} /></div>
            {!firstTime ? <p className="text-xs text-muted-foreground">{t("accounting.settings.startMoveHint", "Moving the date later is refused while entries exist before it.")}</p> : null}
          </div>

          {!firstTime ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="acc-lock">{t("accounting.settings.lockDate", "Lock date")}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-56"><DateField id="acc-lock" value={lock} onChange={setLock} disabled={!canEdit} disableFuture /></div>
                  {canEdit && lock !== "" ? <Button variant="ghost" size="sm" onClick={() => setLock("")}>{t("accounting.settings.clearLock", "Clear")}</Button> : null}
                </div>
                <p className="text-xs text-muted-foreground">{t("accounting.settings.lockExplain", "Nothing can be posted on or before this date; late documents post on the next open day.")}</p>
              </div>

              <div className="space-y-1.5">
                <Label>{t("accounting.settings.fiscalMonth", "Fiscal year starts in")}</Label>
                <Select value={month} onValueChange={setMonth} disabled={!canEdit}>
                  <SelectTrigger className="w-56" aria-label={t("accounting.settings.fiscalMonth", "Fiscal year starts in")}><SelectValue /></SelectTrigger>
                  <SelectContent>{months.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </>
          ) : null}

          {canEdit ? (
            <div className="flex justify-end">
              <Button loading={busy} disabled={!valid || (!firstTime && !changed)} onClick={() => void save()}>
                {firstTime ? t("accounting.settings.startBooks", "Start the books") : t("common.save", "Save")}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {!firstTime ? (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">{t("accounting.settings.poster", "Automatic posting")}</h3>
                <p className="text-sm text-muted-foreground">{t("accounting.settings.posterDesc", "Sales, stock, till cash and supplier documents are turned into entries by themselves every few minutes.")}</p>
              </div>
              {canEdit ? <Button variant="outline" loading={posting} onClick={() => void postNow()}>{t("accounting.settings.postNow", "Post now")}</Button> : null}
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <Stat label={t("accounting.settings.lastRun", "Last run")} value={settings.last_run_at ? fmtDateTime(settings.last_run_at) : t("accounting.settings.never", "Not yet")} />
              <Stat label={t("accounting.settings.postedThrough", "Posted through")} value={settings.posted_through ? fmtDate(settings.posted_through) : "—"} />
              <Stat label={t("accounting.settings.entriesCount", "Entries")} value={fmtNumber(settings.entries_count)} />
              <Stat label={t("accounting.settings.unpostedCount", "Not posted")} value={fmtNumber(settings.unposted_count)} />
            </dl>
            {settings.last_error ? <p role="alert" className="text-sm text-destructive">{t("accounting.settings.lastError", "Last error")}: {settings.last_error}</p> : null}
            {result ? (
              <p role="status" className="text-sm">
                {t("accounting.settings.postResult", "{{posted}} entries posted, {{unposted}} not posted.", { posted: fmtNumber(result.entries_posted), unposted: fmtNumber(result.unposted) })}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="tabular font-medium">{value}</dd>
    </div>
  );
}
