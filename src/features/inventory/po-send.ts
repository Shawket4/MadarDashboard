import type { TFunction } from "i18next";

import type { PurchaseOrderFull, Supplier } from "@/data/api/generated/models";
import { exportFile, type ExcelColumn } from "@/lib/excel";
import { getExportFormat, setExportFormat } from "@/lib/export-format";
import { fmtNumber } from "@/lib/format";
import { latinDigits } from "@/components/inputs/time";

/** A draft or an order waiting for approval goes out as a quote request; anything placed, as an order. */
export const isRfq = (status: string): boolean => status === "draft" || status === "to_approve";

export const poRef = (po: { id: string; reference?: string | null }): string => po.reference || `#${po.id.slice(0, 8)}`;

export const poTitle = (t: TFunction, status: string): string =>
  isRfq(status) ? t("inventory.purchasing.rfqTitle", "Request for quotation") : t("inventory.purchasing.poTitle", "Purchase order");

/** The text of the message: title line, delivery place, one line per item. */
export function poMessage(t: TFunction, po: PurchaseOrderFull, org: string): string {
  const head = isRfq(po.status)
    ? t("inventory.purchasing.rfqMessage", "Request for quotation {{ref}} from {{org}}", { ref: poRef(po), org })
    : t("inventory.purchasing.orderMessage", "Purchase order {{ref}} from {{org}}", { ref: poRef(po), org });
  const lines = po.lines.map((l) => `- ${l.ingredient_name}: ${fmtNumber(l.quantity_ordered)} ${l.purchase_unit}`);
  const place = po.branch_name ? [t("inventory.purchasing.deliverToLine", "Deliver to: {{place}}", { place: po.branch_name })] : [];
  return [head, ...place, ...lines].join("\n");
}

/** wa.me link for the supplier's number (digits only), the order text prefilled. */
export function whatsappUrl(supplier: Pick<Supplier, "phone"> | undefined, text: string): string {
  // A phone typed on an Arabic keyboard holds Arabic-Indic digits: Latin first, then digits only.
  const digits = latinDigits(supplier?.phone ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** The PDF of the order, through the dashboard's one export pipeline (forced to PDF for this file only). */
export async function downloadPoPdf(t: TFunction, po: PurchaseOrderFull, org: string, logoUrl?: string | null): Promise<void> {
  type Row = PurchaseOrderFull["lines"][number];
  const title = poTitle(t, po.status);
  const cols: ExcelColumn<Row>[] = [
    { header: t("inventory.purchasing.item", "Item"), accessor: (l) => l.ingredient_name, type: "text", width: 28 },
    { header: t("inventory.purchasing.qtyOrdered", "Ordered"), accessor: (l) => l.quantity_ordered, type: "quantity", width: 12 },
    { header: t("inventory.purchasing.purchaseUnit", "Purchase unit"), accessor: (l) => l.purchase_unit, type: "text", width: 14 },
    { header: t("inventory.purchasing.lineTotal", "Line total (EGP)"), accessor: (l) => l.line_cost, type: "money", width: 16, total: true },
  ];
  const subtitle = [org, po.supplier_name, po.branch_name ? t("inventory.purchasing.deliverToLine", "Deliver to: {{place}}", { place: po.branch_name }) : null]
    .filter(Boolean)
    .join(" · ");
  const previous = getExportFormat();
  setExportFormat("pdf");
  try {
    await exportFile({
      filename: `Madar-${poRef(po)}`,
      logoUrl: logoUrl ?? undefined,
      sheets: [{ name: title, title: `${title} ${poRef(po)}`, subtitle, columns: cols as unknown as ExcelColumn<Record<string, unknown>>[], rows: po.lines as unknown as Record<string, unknown>[], totals: true }],
    });
  } finally {
    setExportFormat(previous);
  }
}
