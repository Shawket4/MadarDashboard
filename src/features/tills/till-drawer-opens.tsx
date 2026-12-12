import { useTranslation } from "react-i18next";
import { Inbox } from "lucide-react";

import { ListCard } from "@/components/app/list-row";
import { SectionHeader } from "@/components/app/section-header";
import { fmtDateTime } from "@/lib/format";

import type { TillDrawerOpen } from "./api";

/**
 * Every press of the till's own "Open drawer" button with no sale behind it:
 * who, when, on which device. Shown beside the spot views, only when there is
 * one; an older server sends none.
 */
export function DrawerOpenList({ opens }: { opens: TillDrawerOpen[] | null | undefined }) {
  const { t } = useTranslation();
  if (!opens?.length) return null;
  return (
    <section className="space-y-3" data-testid="till-drawer-opens">
      <SectionHeader as="h3" icon={Inbox} title={t("tills.drawerOpens.title", "Drawer opened with no sale")} count={opens.length} />
      <ListCard>
        {opens.map((o) => (
          <div key={o.id} className="min-w-0 px-3 py-3 text-sm sm:px-4" data-testid="drawer-open-row">
            <p className="font-medium">{o.opened_by_name || t("tills.drawerOpens.unknown", "Someone")}</p>
            <p className="text-xs text-muted-foreground">
              <bdi className="tabular-nums">{fmtDateTime(o.opened_at)}</bdi>
              {o.device_code ? (
                <span data-testid="drawer-open-device">
                  {" · "}
                  <bdi dir="ltr">{o.device_code}</bdi>
                </span>
              ) : null}
            </p>
          </div>
        ))}
      </ListCard>
    </section>
  );
}
