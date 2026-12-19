/** Settings > Accounting > Not posted: documents the poster could not book, why, and "Post again". */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { runAccountingPoster, useGetAccountMapping, useListUnpostedDocuments } from "@/data/api/generated/api";
import type { MappingRow, UnpostedDocument } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate, fmtDateTime, fmtNumber } from "@/lib/format";
import { accErrorMessage, invalidateAccounting } from "../accounts/lib";
import type { MappingFocus } from "./mapping-tab";
import { refText } from "./mapping-lib";

/** The role and ref a missing-mapping refusal is about (`reason_vars` = `{role, ref}`), if it says. */
export function missingTarget(d: Pick<UnpostedDocument, "reason_code" | "reason_vars">): MappingFocus | null {
  if (d.reason_code !== "ACC_MAPPING_MISSING") return null;
  const v = (d.reason_vars ?? {}) as Record<string, unknown>;
  return typeof v.role === "string" ? { role: v.role, ref: typeof v.ref === "string" ? v.ref : "" } : null;
}

/** The reason in words. A missing mapping names which role (and which method, branch...) is unmapped. */
export function reasonWords(d: UnpostedDocument, mapping: MappingRow[], t: TFunction): string {
  const target = missingTarget(d);
  if (target) {
    const row = mapping.find((m) => m.role === target.role && (m.ref ?? "") === target.ref);
    const ref = target.ref === "" ? "" : refText({ role: target.role, ref: target.ref, ref_label: row?.ref_label }, t);
    const role = t(`accounting.roles.${target.role}`, target.role);
    return t("accounting.unposted.mappingMissing", "No account is mapped for {{what}}.", { what: ref ? `${role} · ${ref}` : role });
  }
  const vars = { ...((d.reason_vars ?? {}) as Record<string, unknown>) };
  if (typeof vars.role === "string") vars.role = t(`accounting.roles.${vars.role}`, vars.role);
  return t(`errors.codes.${d.reason_code}`, { ...vars, defaultValue: d.reason_code });
}

export function UnpostedTab({ canEdit, onOpenMapping }: { canEdit: boolean; onOpenMapping: (f: MappingFocus) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const q = useListUnpostedDocuments(orgId, {}, { query: { enabled: !!orgId } });
  const mapQ = useGetAccountMapping(orgId, { query: { enabled: !!orgId } });
  const [busy, setBusy] = useState<string | "all" | null>(null);

  const run = async (ids: string[] | null) => {
    setBusy(ids ? ids[0] : "all");
    try {
      const r = await runAccountingPoster(orgId, ids ? { source_ids: ids } : {});
      await invalidateAccounting();
      toast.success(t("accounting.settings.postResult", "{{posted}} entries posted, {{unposted}} not posted.", { posted: fmtNumber(r.entries_posted), unposted: fmtNumber(r.unposted) }));
    } catch (e) {
      toast.error(accErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (q.isError) return <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.isLoading) return <Skeleton className="h-48 w-full" />;
  const docs = q.data ?? [];
  if (docs.length === 0) return <EmptyState title={t("accounting.unposted.none", "Everything is posted.")} description={t("accounting.unposted.noneDesc", "Documents the books could not post would be listed here.")} />;
  const mapping = mapQ.data?.rows ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t("accounting.unposted.desc", "The business documents stand. They are booked as soon as the reason is fixed and they are posted again.")}</p>
        {canEdit ? <Button variant="outline" loading={busy === "all"} onClick={() => void run(null)}>{t("accounting.unposted.postAll", "Post all again")}</Button> : null}
      </div>
      <Card className="overflow-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("accounting.common.source", "Source")}</TableHead>
              <TableHead>{t("accounting.common.reference", "Reference")}</TableHead>
              <TableHead>{t("accounting.common.branch", "Branch")}</TableHead>
              <TableHead>{t("accounting.common.date", "Date")}</TableHead>
              <TableHead>{t("accounting.unposted.reason", "Reason")}</TableHead>
              <TableHead className="text-end">{t("accounting.unposted.attempts", "Attempts")}</TableHead>
              <TableHead>{t("accounting.unposted.lastTried", "Last tried")}</TableHead>
              {canEdit ? <TableHead><span className="sr-only">{t("accounting.accounts.actions", "Actions")}</span></TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.map((d) => {
              const target = missingTarget(d);
              return (
                <TableRow key={d.source_id} data-testid="unposted-row">
                  <TableCell>{t(`accounting.sourceTypes.${d.source_type}`, d.source_type)}</TableCell>
                  <TableCell className="tabular" dir="ltr">{d.source_ref}</TableCell>
                  <TableCell>{d.branch_name ?? "—"}</TableCell>
                  <TableCell>{d.business_date ? fmtDate(d.business_date) : "—"}</TableCell>
                  <TableCell className="max-w-sm">
                    <span>{reasonWords(d, mapping, t)}</span>
                    {target ? (
                      <Button variant="link" size="sm" className="ms-2 h-auto p-0" onClick={() => onOpenMapping(target)}>
                        {t("accounting.unposted.openMapping", "Open the mapping")}
                      </Button>
                    ) : null}
                  </TableCell>
                  <TableCell className="tabular text-end">{fmtNumber(d.attempts)}</TableCell>
                  <TableCell>{fmtDateTime(d.last_checked_at)}</TableCell>
                  {canEdit ? (
                    <TableCell className="text-end">
                      <Button variant="outline" size="sm" loading={busy === d.source_id} onClick={() => void run([d.source_id])}>
                        {t("accounting.unposted.postAgain", "Post again")}
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
