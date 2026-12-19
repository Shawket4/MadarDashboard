import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { MatchPanel } = await import("./match-panel");

// BL-124: 14 sacks of flour, ordered at 1,500.00, billed at 1,540.00 (+2.7%).
const match = {
  doc_id: "d", bill_control: "received", tolerance_bp: 200, match_blocks: false, blocks_posting: false, can_approve: false, warnings: [],
  lines: [{
    doc_line_id: "l", purchase_order_id: "p", purchase_order_line_id: "pl", item_name: "Flour, 50 kg sack", purchase_unit: "sack",
    ordered_qty: 14, received_qty: 14, returned_qty: 0, billed_qty: 14, to_bill_qty: 0,
    po_unit_price: 150_000, receipt_unit_price: 150_000, bill_unit_price: 154_000,
    po_line_total: 2_100_000, receipt_line_total: 2_100_000, bill_line_total: 2_156_000,
    warnings: [{ kind: "price_off", against: "order", diff_bp: 270, tolerance_bp: 200, amount: 56_000 }],
  }],
};

describe("match panel", () => {
  it("shows Ordered / Received / Billed and the BL-124 sentences", () => {
    render(<MatchPanel match={match as never} supplierName="Delta Mills" supplierNumber="5610" />);
    expect(screen.getByText("Ordered")).toBeInTheDocument();
    expect(screen.getByText("Received")).toBeInTheDocument();
    expect(screen.getByText("Billed")).toBeInTheDocument();
    expect(screen.getByText("EGP 21,560.00")).toBeInTheDocument();
    expect(screen.getByText(/Price 2\.7% above the order\. Your tolerance is 2%\. Price difference: EGP 560\.00\./)).toBeInTheDocument();
    expect(screen.getByText("Quantity matches. 14 ordered, 14 received, 14 billed.")).toBeInTheDocument();
  });
});
