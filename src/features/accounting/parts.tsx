import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { EmptyState } from "@/components/app/empty-state";
import { Link } from "@/components/app/link";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { useGetAccountingSettings, useListAccounts } from "@/data/api/generated/api";
import type { EntryKind, EntryStatus, JournalEntry } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate } from "@/lib/format";
import { ACCOUNT_TYPE_ORDER, KIND_TONES, STATUS_TONES } from "./lib";

export function EntryKindPill({ kind }: { kind: EntryKind }) {
  const { t } = useTranslation();
  return <StatusPill tone={KIND_TONES[kind]}>{t(`accounting.entryKinds.${kind}`, kind)}</StatusPill>;
}

export function EntryStatusPill({ status }: { status: EntryStatus }) {
  const { t } = useTranslation();
  return <StatusPill popOn={status} tone={STATUS_TONES[status]}>{t(`accounting.entryStatuses.${status}`, status)}</StatusPill>;
}

/** "Sales day · POS-2026-12-19": what the source column says (type words, then the source's own reference). */
export function sourceText(e: Pick<JournalEntry, "source_type" | "source_ref">, t: (k: string, f: string) => string): string {
  if (!e.source_type) return "";
  const words = t(`accounting.sourceTypes.${e.source_type}`, e.source_type);
  return e.source_ref ? `${words} · ${e.source_ref}` : words;
}

/** The books' settings for this org (also seeds the chart on first call). */
export function useAccountingSettings() {
  const orgId = useOrgId() ?? "";
  return useGetAccountingSettings(orgId, { query: { enabled: !!orgId } });
}

/** "Books posted through 18 Dec 2026", or nothing while unknown. */
export function PostedThrough({ date }: { date?: string | null }) {
  const { t } = useTranslation();
  if (!date) return null;
  return (
    <p className="text-sm text-muted-foreground" data-testid="posted-through">
      {t("accounting.common.postedThrough", "Books posted through {{date}}", { date: fmtDate(date) })}
    </p>
  );
}

/** The books are not set up: say so and point at the settings. */
export function NotSetUp() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t("accounting.common.notSetUp", "The books are not set up yet.")}
      description={t("accounting.common.notSetUpBody", "Choose the date the books start from in Settings › Accounting. Documents from that date on are posted automatically.")}
      action={<Button asChild><Link to="/settings/accounting">{t("accounting.common.goToSettings", "Open accounting settings")}</Link></Button>}
    />
  );
}

/** Active accounts as combobox options: code and name, in the chart's type order, the type as the hint. */
export function useAccountOptions() {
  const orgId = useOrgId() ?? "";
  const q = useListAccounts(orgId, {}, { query: { enabled: !!orgId } });
  const { t } = useTranslation();
  const options = useMemo(() => {
    const rank = (ty: string) => ACCOUNT_TYPE_ORDER.indexOf(ty as (typeof ACCOUNT_TYPE_ORDER)[number]);
    return [...(q.data ?? [])]
      .sort((a, b) => rank(a.type) - rank(b.type) || a.code.localeCompare(b.code, undefined, { numeric: true }))
      .map((a) => ({
        value: a.id,
        label: `${a.code} · ${a.name}`,
        hint: t(`accounting.accountTypes.${a.type}`, a.type),
        keywords: `${a.code} ${a.name_en} ${a.name_ar}`,
      }));
  }, [q.data, t]);
  return { ...q, options };
}

export function AccountPicker({ value, onChange, placeholder, className }: { value: string | null; onChange: (id: string) => void; placeholder?: string; className?: string }) {
  const { t } = useTranslation();
  const { options } = useAccountOptions();
  return (
    <Combobox
      options={options}
      value={value}
      onChange={onChange}
      className={className}
      placeholder={placeholder ?? t("accounting.ledger.pickAccount", "Pick an account")}
      searchPlaceholder={t("accounting.ledger.searchAccount", "Search by code or name")}
      aria-label={t("accounting.common.account", "Account")}
    />
  );
}
