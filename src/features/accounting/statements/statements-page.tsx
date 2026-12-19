/**
 * Financial statements: Trial balance, Profit and loss, Balance sheet and VAT.
 * The server works every figure out; each tab only lays them out, says how far
 * the books are posted, and exports through the one export panel.
 */
import { useTranslation } from "react-i18next";

import { Page, PageHeader } from "@/components/app/page";
import { PageTabsList, PageTabsTrigger } from "@/components/app/page-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useListFilters } from "@/data/scope/use-list-filters";
import { statementsSearch } from "../search";
import { BalanceSheetTab } from "./balance-sheet-tab";
import { ProfitLossTab } from "./profit-loss-tab";
import { TrialBalanceTab } from "./trial-balance-tab";
import { VatTab } from "./vat-tab";

type Tab = "trial" | "pl" | "bs" | "vat";

export function StatementsPage() {
  const { t } = useTranslation();
  const filters = useListFilters(statementsSearch);
  const tab = filters.values.tab as Tab;
  const triggers: Record<Tab, string> = {
    trial: t("accounting.statements.tabs.trial", "Trial balance"),
    pl: t("accounting.statements.tabs.pl", "Profit and loss"),
    bs: t("accounting.statements.tabs.bs", "Balance sheet"),
    vat: t("accounting.statements.tabs.vat", "VAT"),
  };
  return (
    <Page>
      <Tabs value={tab} onValueChange={(v) => filters.set({ tab: v as Tab })} className="gap-6">
        <PageHeader
          title={t("accounting.statements.title", "Financial statements")}
          below={
            <PageTabsList prefetch="tab">
              {(Object.keys(triggers) as Tab[]).map((k, i) => <PageTabsTrigger key={k} value={k} className={i === 0 ? "first:ps-0" : undefined}>{triggers[k]}</PageTabsTrigger>)}
            </PageTabsList>
          }
        />
        <TabsContent value="trial"><TrialBalanceTab /></TabsContent>
        <TabsContent value="pl"><ProfitLossTab /></TabsContent>
        <TabsContent value="bs"><BalanceSheetTab /></TabsContent>
        <TabsContent value="vat"><VatTab /></TabsContent>
      </Tabs>
    </Page>
  );
}
