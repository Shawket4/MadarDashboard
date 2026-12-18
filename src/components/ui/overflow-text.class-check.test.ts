/**
 * Truncated text has one home: <OverflowText> (overflow-text.tsx), which shows
 * the full text on hover or tap. This scans every .tsx for a truncating class
 * (`truncate`, `text-ellipsis`, `line-clamp-N`, `text-clip`) and fails on one
 * that is not in the component and not in ALLOW below.
 *
 * ALLOW key = path + "::" + a snippet of the line, so it survives line moves.
 * The `TODO(release-b): migrate` entries are the remaining work; delete each
 * as its site moves to <OverflowText>. Money is never truncated, so no money
 * site belongs in this list.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../..");
const HOME = "src/components/ui/overflow-text.tsx";
const SKIP = /(^|\/)(node_modules|generated)(\/|$)|^src\/routeTree\.gen\.ts$|\.test\.tsx$/;
const CLASS = /(?<![\w-])(?:truncate|text-ellipsis|text-clip|line-clamp-\d)(?![\w-])/;

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (SKIP.test(rel)) continue;
    if (statSync(join(ROOT, rel)).isDirectory()) yield* files(rel);
    else if (name.endsWith(".tsx")) yield rel;
  }
}

/** [reason, path, snippet]: any line of `path` containing `snippet` is allowed. */
const TODO = "TODO(release-b): migrate";
const ALLOW: Array<[string, string, string]> = [
  [TODO, "src/components/app/delivery-kpis.tsx", "<p className=\"min-w-0 flex-1 truncate text-sm font-medium text-muted-f"],
  [TODO, "src/components/app/ledger-strip.tsx", "className=\"max-w-full cursor-pointer truncate text-start underline dec"],
  [TODO, "src/components/app/list-row.tsx", "{meta ? <span className={cn(\"mt-0.5 block text-[13px] text-muted-foreg"],
  [TODO, "src/components/app/page.tsx", "<h1 className=\"truncate text-2xl leading-tight font-bold tracking-[-0."],
  [TODO, "src/components/inputs/birthday-field.tsx", "<span id={valueId} className={cn(\"min-w-0 flex-1 truncate\", !has && \"t"],
  [TODO, "src/components/inputs/birthday-field.tsx", "\"flex snap-center items-center justify-center truncate px-1 text-lg ta"],
  [TODO, "src/components/loyalty-card/designed-card.tsx", "<p className=\"truncate text-[10px] font-semibold tracking-wide upperca"],
  [TODO, "src/components/loyalty-card/designed-card.tsx", "<p className={big ? \"truncate text-3xl leading-tight\" : \"truncate text"],
  [TODO, "src/components/loyalty-card/designed-card.tsx", "<p className=\"min-w-0 truncate pb-0.5 text-[17px] leading-tight font-m"],
  [TODO, "src/components/loyalty-card/loyalty-card.tsx", "<p className=\"truncate text-[17px] font-semibold leading-tight trackin"],
  [TODO, "src/components/loyalty-card/loyalty-card.tsx", "<p className=\"mt-0.5 truncate text-[13px] leading-tight\" style={{ colo"],
  [TODO, "src/components/loyalty-card/loyalty-card.tsx", "<span className=\"min-w-0 truncate text-[15px]\" style={{ color: brand.m"],
  [TODO, "src/components/loyalty-card/loyalty-card.tsx", "className=\"min-w-0 truncate pb-0.5 text-[17px] font-medium leading-tig"],
  [TODO, "src/components/ui/alert.tsx", "\"col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight\","],
  [TODO, "src/components/ui/select.tsx", "\"flex w-fit items-center justify-between gap-2 rounded-md border borde"],
  ["TODO(release-b): migrate (cva/selector class on the menu button: the label span is the truncating child; needs a wrapper)", "src/components/ui/sidebar.tsx", "\"peer/menu-button flex w-full items-center gap-2 overflow-hidden round"],
  ["TODO(release-b): migrate (cva/selector class on the menu button: the label span is the truncating child; needs a wrapper)", "src/components/ui/sidebar.tsx", "\"flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden r"],
  [TODO, "src/features/basira/conversation-list.tsx", "<span className=\"mt-0.5 block truncate text-[11px] text-muted-foregrou"],
  [TODO, "src/features/bookings/bookings-page.tsx", "className={cn(\"absolute top-1.5 h-8 truncate rounded-md border px-2 te"],
  [TODO, "src/features/branches/branches-page.tsx", "<p className=\"flex items-center gap-2 truncate text-sm font-semibold\">"],
  [TODO, "src/features/combos/combos-page.tsx", "<p className=\"flex flex-wrap items-center gap-1.5 truncate text-sm fon"],
  [TODO, "src/features/combos/combos-page.tsx", "<p dir=\"rtl\" className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/combos/slots-editor.tsx", "<h3 id={`slot-${i}-title`} className=\"truncate text-sm font-semibold\">"],
  [TODO, "src/features/customers/customer-link.tsx", "<span dir=\"auto\" className=\"truncate\">"],
  [TODO, "src/features/customers/customers-list.tsx", "<span dir=\"auto\" className=\"truncate font-medium\">"],
  [TODO, "src/features/dawam/schedule-page.tsx", "<div className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/dawam/setup-page.tsx", "<span className={cn(\"block truncate text-sm\", current ? \"font-semibold"],
  [TODO, "src/features/deals/deals-page.tsx", "<p dir=\"rtl\" className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/deals/deals-page.tsx", "<span className=\"line-clamp-2 max-w-xs text-sm text-muted-foreground\">"],
  [TODO, "src/features/delivery/zones-page.tsx", "<span className=\"block truncate text-sm font-semibold\">"],
  [TODO, "src/features/delivery/zones-page.tsx", "<span className=\"block truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/devices/devices-page.tsx", "<p className=\"truncate font-semibold\">"],
  [TODO, "src/features/devices/devices-page.tsx", "<p dir=\"ltr\" className=\"max-w-xs truncate text-left rtl:text-right fon"],
  [TODO, "src/features/floor/properties-panel.tsx", "<h2 className=\"truncate text-sm font-semibold\">"],
  [TODO, "src/features/floor/table-history.tsx", "<CustomerLink name={name} customerId={s.customer_id} control={customer"],
  [TODO, "src/features/floor/transfer-queue.tsx", "<span className=\"truncate text-sm font-semibold\">"],
  [TODO, "src/features/floor/transfer-queue.tsx", "<p className=\"mt-1 line-clamp-2 text-xs text-muted-foreground\">{tr.not"],
  [TODO, "src/features/insights/margin-watch-card.tsx", "<span className=\"truncate font-medium\">"],
  [TODO, "src/features/insights/margin-watch-card.tsx", "<p className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/integrations/integrations-page.tsx", "<p className=\"truncate text-sm font-semibold\">"],
  [TODO, "src/features/integrations/integrations-page.tsx", "className=\"truncate font-mono text-xs text-muted-foreground\""],
  [TODO, "src/features/inventory/transfer-drawer.tsx", "<p className=\"flex items-center gap-2 text-sm font-medium\"><span class"],
  [TODO, "src/features/inventory/transfers-page.tsx", "cell: ({ row }) => <span className=\"line-clamp-1 max-w-72 text-sm\">{li"],
  [TODO, "src/features/links/admin/links-pane.tsx", "<p className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/links/public/links-page.tsx", "<span className=\"line-clamp-2 text-[13px] leading-5 text-muted-foregro"],
  [TODO, "src/features/loyalty/admin/members/google-object-dialog.tsx", "<DialogTitle className=\"truncate\">"],
  [TODO, "src/features/loyalty/admin/sign-up-code.tsx", "<span className=\"min-w-0 flex-1 truncate font-medium text-foreground\">"],
  [TODO, "src/features/menu-import/foodics-import-dialog.tsx", "<span className=\"truncate text-muted-foreground\" dir=\"ltr\">"],
  [TODO, "src/features/menu/category-image-field.tsx", "<span className=\"line-clamp-2 text-xs leading-tight\">{name}</span>"],
  [TODO, "src/features/menu/combined/combined-list.tsx", "<span className=\"truncate text-sm font-medium\" data-testid={`combined-"],
  [TODO, "src/features/menu/groups/groups-page.tsx", "<span dir=\"rtl\" className=\"block truncate text-xs text-muted-foregroun"],
  [TODO, "src/features/menu/pricing/pricing-availability-page.tsx", "<span className=\"min-w-0 truncate text-sm font-medium\">"],
  [TODO, "src/features/menu/recipe/bases-page.tsx", "<p className=\"flex items-center gap-2 truncate text-sm font-medium\">"],
  [TODO, "src/features/menu/recipe/packaging-rules-page.tsx", "<p className=\"flex items-center gap-2 truncate text-sm font-medium\">"],
  [TODO, "src/features/menu/recipe/packaging-rules-page.tsx", "<p className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/menu/studio/section-steps.tsx", "<p className=\"truncate text-sm font-medium\">"],
  [TODO, "src/features/menu/studio/section-steps.tsx", "<p className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/menu/studio/section-steps.tsx", "<span className=\"line-clamp-2 text-xs text-muted-foreground\">{noteOf(p"],
  [TODO, "src/features/orgs/orgs-page.tsx", "<div className=\"min-w-0\"><p className=\"truncate text-sm font-semibold\""],
  [TODO, "src/features/orgs/provision-wizard.tsx", "<span className={cn(\"truncate\", i === step ? \"font-medium\" : \"text-mut"],
  [TODO, "src/features/payment-methods/allow-list-editor.tsx", "<p className={cn(\"truncate text-sm font-semibold\", mono && \"font-mono\""],
  [TODO, "src/features/public-ordering/components/branch-step.tsx", "\"block truncate font-serif font-medium\","],
  [TODO, "src/features/public-ordering/components/cart-lines.tsx", "<span className=\"truncate\">"],
  [TODO, "src/features/public-ordering/components/combo-customizer.tsx", "<span className={cn(\"block truncate text-sm font-medium\", off && \"text"],
  [TODO, "src/features/public-ordering/components/delivery-map.tsx", "<span className=\"line-clamp-2\">{r.label}</span>"],
  [TODO, "src/features/public-ordering/components/menu-step.tsx", "<span className=\"truncate\">"],
  [TODO, "src/features/public-ordering/components/menu-step.tsx", "<span data-testid=\"menu-card-variants\" dir=\"auto\" className=\"mt-0.5 tr"],
  [TODO, "src/features/public-ordering/components/menu-step.tsx", "<span className=\"mt-0.5 line-clamp-1 text-xs text-muted-foreground\">{d"],
  [TODO, "src/features/public-ordering/public-ordering-page.tsx", "<p className=\"truncate text-sm font-medium\">"],
  [TODO, "src/features/qr/codes-section.tsx", "/// `truncate` sets `white-space: nowrap`, which makes an element's MI"],
  [TODO, "src/features/qr/qr-preview-dialog.tsx", "*  - **URLs wrap at any character.** `truncate` sets `white-space: now"],
  [TODO, "src/features/reports/payouts/sections.tsx", "<span className={cn(\"min-w-0 flex-1 truncate text-sm font-medium\", !it"],
  [TODO, "src/features/reports/tills/sales-tab.tsx", "<span className=\"min-w-0 truncate font-medium\">"],
  [TODO, "src/features/rewards-teller/counter-screen.tsx", "<span className=\"block max-w-40 truncate font-semibold lg:max-w-none\">"],
  [TODO, "src/features/rewards-teller/member-card.tsx", "<h2 className=\"truncate text-[28px] font-semibold leading-tight tracki"],
  [TODO, "src/features/rewards-teller/member-card.tsx", "<bdi className=\"truncate\">{tr.name}</bdi>"],
  [TODO, "src/features/rewards-teller/member-card.tsx", "<p className=\"truncate font-semibold\">"],
  [TODO, "src/features/rewards-teller/member-card.tsx", "<p className=\"truncate text-[15px] font-semibold\">"],
  [TODO, "src/features/rewards-teller/rewards-app.tsx", "<span className=\"max-w-28 truncate text-sm font-semibold\">"],
  [TODO, "src/features/rewards/card/wallet-preview.tsx", "<p className=\"truncate text-[10px] font-semibold tracking-wide upperca"],
  [TODO, "src/features/rewards/card/wallet-preview.tsx", "<p className={big ? \"truncate text-3xl leading-tight\" : \"truncate text"],
  [TODO, "src/features/rewards/card/wallet-preview.tsx", "<p className={i === 0 ? \"truncate text-2xl\" : \"truncate text-base\"}>{v"],
  [TODO, "src/features/rewards/members/member-page.tsx", "<h3 className=\"min-w-0 truncate text-sm font-semibold\">"],
  [TODO, "src/features/rewards/members/members-page.tsx", "<span className=\"truncate font-medium\" dir=\"auto\">"],
  [TODO, "src/features/rewards/overview/overview-page.tsx", "<p className=\"min-w-0 truncate\" dir=\"auto\">"],
  [TODO, "src/features/settings/shop-address-card.tsx", "<p dir=\"ltr\" className=\"truncate font-mono text-sm\" title={url}>"],
  [TODO, "src/features/staff/attendance-page.tsx", "<div className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/staff/employees-page.tsx", "<div className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/staff/schedule-grid.tsx", "<td className=\"sticky start-0 z-10 max-w-[12rem] truncate border-t bg-"],
  [TODO, "src/features/staff/schedule-grid.tsx", "\"h-8 w-full truncate rounded-md border px-2 text-xs transition-colors "],
  [TODO, "src/features/tills/till-by-person.tsx", "<TableCell className=\"w-full max-w-0 truncate px-2 font-medium\" dir=\"a"],
  [TODO, "src/features/tills/tills-page.tsx", "<p className=\"truncate text-xs text-muted-foreground\">"],
  [TODO, "src/features/users/users-page.tsx", "<div className=\"min-w-0\"><p className=\"truncate text-sm font-semibold\""],
];

const allowed = (f: string, line: string) => ALLOW.some(([, p, snip]) => p === f && line.includes(snip));

describe("truncated text goes through <OverflowText>", () => {
  it("no truncating class outside overflow-text.tsx unless allow-listed", () => {
    const bad: string[] = [];
    for (const f of files("src")) {
      if (f === HOME) continue;
      readFileSync(join(ROOT, f), "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (CLASS.test(line) && !allowed(f, line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`);
        });
    }
    expect(bad).toEqual([]);
  });

  it("every allow-list entry still matches a line (delete migrated ones)", () => {
    const stale = ALLOW.filter(([, p, snip]) =>
      !readFileSync(join(ROOT, p), "utf8").split("\n").some((l) => CLASS.test(l) && l.includes(snip)),
    ).map(([, p, snip]) => `${p}::${snip}`);
    expect(stale).toEqual([]);
  });

  it("allow-list reasons are written", () => {
    expect(ALLOW.filter(([r]) => !r.trim())).toEqual([]);
    expect(TODO).toBeTruthy();
  });
});
