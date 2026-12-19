/**
 * Settings > Accounting > Account mapping: which account each posting role
 * (and each payment method, branch, pay-out type...) books to. Rows are grouped;
 * the account list is filtered to the kinds the row accepts. Unset = the
 * default. All changed rows save in one request.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/components/app/empty-state";
import { useLang } from "@/components/inputs/use-lang";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { putAccountMapping, useGetAccountMapping, useListAccounts } from "@/data/api/generated/api";
import type { MappingRow } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useOrgId } from "@/hooks/use-org-id";
import { cn } from "@/lib/utils";
import { accErrorMessage, accountName, invalidateAccounting } from "../accounts/lib";
import { GROUP_FALLBACK, ROLE_GROUPS, accountsFor, groupOf, refOf, refText, rowKey, type GroupKey } from "./mapping-lib";

const DEFAULT = "__default";

export interface MappingFocus { role: string; ref: string }

export function MappingTab({ canEdit, focus }: { canEdit: boolean; focus: MappingFocus | null }) {
  const { t } = useTranslation();
  const { lang } = useLang();
  const orgId = useOrgId() ?? "";
  const q = useGetAccountMapping(orgId, { query: { enabled: !!orgId } });
  const accountsQ = useListAccounts(orgId, {}, { query: { enabled: !!orgId } });
  // key -> the chosen account id, or null = back to the default. Absent = untouched.
  const [edits, setEdits] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const focusRef = useRef<HTMLDivElement | null>(null);

  const accounts = useMemo(() => accountsQ.data ?? [], [accountsQ.data]);
  const byId = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const accountLabel = (id: string | null | undefined) => {
    const a = id ? byId.get(id) : undefined;
    return a ? `${a.code} · ${accountName(a, lang)}` : "";
  };

  const rows = useMemo(() => q.data?.rows ?? [], [q.data]);
  const groups = useMemo(() => {
    const out = new Map<GroupKey, MappingRow[]>();
    for (const r of rows) {
      const k = groupOf(r.role);
      out.set(k, [...(out.get(k) ?? []), r]);
    }
    return ROLE_GROUPS.map((g) => ({ key: g.key, rows: sortRows(out.get(g.key) ?? [], g.roles as readonly string[]) })).filter((g) => g.rows.length > 0);
  }, [rows]);

  useEffect(() => {
    if (focus) focusRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, [focus, q.data]);

  const valueOf = (r: MappingRow): string | null => (rowKey(r) in edits ? edits[rowKey(r)] : (r.account_id ?? null));
  const setRow = (r: MappingRow, v: string) => {
    const next = v === DEFAULT ? null : v;
    setEdits((p) => {
      const copy = { ...p };
      // Back to what is stored: not a change.
      if (next === (r.account_id ?? null)) delete copy[rowKey(r)];
      else copy[rowKey(r)] = next;
      return copy;
    });
  };
  const changedCount = Object.keys(edits).length;

  const save = async () => {
    setBusy(true);
    try {
      const body = { rows: rows.filter((r) => rowKey(r) in edits).map((r) => ({ role: r.role, ref: refOf(r), account_id: edits[rowKey(r)] })) };
      await putAccountMapping(orgId, body);
      await invalidateAccounting();
      setEdits({});
      toast.success(t("accounting.toast.saved", "Saved."));
    } catch (e) {
      toast.error(accErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (q.isError) return <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.isLoading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {t("accounting.mapping.desc", "Choose the account each kind of money lands in. A row left on the default uses the standard chart's account.")}
      </p>
      {groups.map((g) => (
        <section key={g.key} aria-label={t(`accounting.mapping.groups.${g.key}`, GROUP_FALLBACK[g.key])}>
          <h3 className="mb-2 text-base font-semibold">{t(`accounting.mapping.groups.${g.key}`, GROUP_FALLBACK[g.key])}</h3>
          <Card className="divide-y p-0">
            {g.rows.map((r) => {
              const current = valueOf(r);
              const options = accountsFor(accounts, r.allowed, current);
              const missing = r.required && current === null && !r.default_account_id;
              const isFocus = !!focus && focus.role === r.role && focus.ref === refOf(r);
              const label = `${t(`accounting.roles.${r.role}`, r.role)} · ${refText(r, t)}`;
              return (
                <div
                  key={rowKey(r)}
                  ref={isFocus ? focusRef : undefined}
                  data-testid="mapping-row"
                  data-focused={isFocus || undefined}
                  className={cn("grid grid-cols-1 items-center gap-2 p-3 sm:grid-cols-[1fr_minmax(0,18rem)]", isFocus && "bg-warning/10 ring-2 ring-warning/60 ring-inset")}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{t(`accounting.roles.${r.role}`, r.role)}</span>
                      {refOf(r) !== "" ? <span className="text-sm text-muted-foreground">{refText(r, t)}</span> : null}
                      {missing ? <Badge variant="destructive">{t("accounting.mapping.required", "Required")}</Badge> : null}
                    </div>
                    {current === null && r.default_account_id ? (
                      <p className="text-xs text-muted-foreground">{t("accounting.mapping.defaultHint", "Default: {{account}}", { account: accountLabel(r.default_account_id) })}</p>
                    ) : null}
                  </div>
                  <Select value={current ?? DEFAULT} onValueChange={(v) => setRow(r, v)} disabled={!canEdit}>
                    <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={DEFAULT}>
                        {r.default_account_id ? t("accounting.mapping.useDefault", "Default ({{account}})", { account: accountLabel(r.default_account_id) }) : t("accounting.mapping.notSet", "Not set")}
                      </SelectItem>
                      {options.map((a) => (
                        <SelectItem key={a.id} value={a.id}>{`${a.code} · ${accountName(a, lang)}`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </Card>
        </section>
      ))}
      {canEdit ? (
        <div className="flex items-center justify-end gap-3">
          {changedCount > 0 ? <span className="text-sm text-muted-foreground">{t("accounting.mapping.changed", "{{count}} changed", { count: changedCount })}</span> : null}
          <Button variant="outline" disabled={changedCount === 0 || busy} onClick={() => setEdits({})}>{t("accounting.mapping.discard", "Discard")}</Button>
          <Button loading={busy} disabled={changedCount === 0} onClick={() => void save()}>{t("common.save", "Save")}</Button>
        </div>
      ) : null}
    </div>
  );
}

/** Rows in the group's role order, then by their ref. */
function sortRows(rows: MappingRow[], order: readonly string[]): MappingRow[] {
  return [...rows].sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || refOf(a).localeCompare(refOf(b)));
}
