/**
 * Settings > Accounting (`accounting.settings.edit`): the books' dates and
 * poster, the account mapping, and the documents that could not be posted.
 * Until a start date is saved, only the "Start the books" form shows.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/components/app/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetAccountingSettings } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { PaneHeader } from "@/features/settings/pane-header";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { BooksTab } from "./books-tab";
import { MappingTab, type MappingFocus } from "./mapping-tab";
import { UnpostedTab } from "./unposted-tab";

type TabKey = "books" | "mapping" | "unposted";

export function AccountingSettingsPage() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const authz = useAuthz();
  const canEdit = authz.can(Cap.accountingSettingsEdit);
  const q = useGetAccountingSettings(orgId, { query: { enabled: !!orgId } });
  const [tab, setTab] = useState<TabKey>("books");
  const [focus, setFocus] = useState<MappingFocus | null>(null);

  const s = q.data;

  return (
    <div className="space-y-6">
      <PaneHeader
        title={t("nav.settingsAccounting", "Accounting")}
        description={t("nav.settingsAccountingDesc", "Start and lock dates, account mapping and documents not posted.")}
      />
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !s ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {!s.set_up ? (
            <div className="rounded-lg border bg-secondary/40 p-4">
              <p className="font-medium">{t("accounting.common.notSetUp", "The books are not set up yet.")}</p>
              <p className="text-sm text-muted-foreground">{t("accounting.settings.notSetUpHere", "Choose the date the books start from below. Documents from that date on are posted automatically.")}</p>
            </div>
          ) : null}
          {s.set_up ? (
            <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
              <TabsList>
                <TabsTrigger value="books">{t("accounting.settings.tabBooks", "Books")}</TabsTrigger>
                <TabsTrigger value="mapping">{t("accounting.settings.tabMapping", "Account mapping")}</TabsTrigger>
                <TabsTrigger value="unposted">
                  {t("accounting.settings.tabUnposted", "Not posted")}
                  {s.unposted_count > 0 ? <span className="ms-1.5 tabular text-xs">({s.unposted_count})</span> : null}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="books"><BooksTab settings={s} canEdit={canEdit} /></TabsContent>
              <TabsContent value="mapping"><MappingTab canEdit={canEdit} focus={focus} /></TabsContent>
              <TabsContent value="unposted">
                <UnpostedTab canEdit={canEdit} onOpenMapping={(f) => { setFocus(f); setTab("mapping"); }} />
              </TabsContent>
            </Tabs>
          ) : (
            <BooksTab settings={s} canEdit={canEdit} />
          )}
        </>
      )}
    </div>
  );
}
