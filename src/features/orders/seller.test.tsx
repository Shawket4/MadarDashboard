/**
 * "Teller" on an order means who sold it (TELLER_PICK §3.1): the person picked
 * at checkout (`sold_by`), else whoever was signed in (`teller_id`). With
 * nobody picked, every surface reads exactly as before.
 */
import { render, screen } from "@testing-library/react";
import type { TFunction } from "i18next";
import { describe, expect, it, vi } from "vitest";

import type { Order } from "@/data/api/generated/models";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: vi.fn(() => false) }));

await import("@/i18n");
const { DataTable } = await import("@/components/app/data-table");
const { sellerName, servedByText, servers, signedInOther, tellerColumn, tipShares } = await import("./seller");

const t = ((key: string, fallback?: string) => fallback ?? key) as unknown as TFunction;

const order = (over: Partial<Order> = {}) =>
  ({ id: "o1", teller_id: "u-mona", teller_name: "Mona Adel", sold_by: null, sold_by_name: null, ...over }) as Order;
const picked = order({ sold_by: "u-karim", sold_by_name: "Karim Saleh" });

describe("who sold an order", () => {
  it("is the person picked at checkout", () => {
    expect(sellerName(picked)).toBe("Karim Saleh");
  });

  it("is whoever was signed in when nobody was picked (or the order predates the field)", () => {
    expect(sellerName(order())).toBe("Mona Adel");
    expect(sellerName({ teller_name: "Mona Adel" })).toBe("Mona Adel");
  });
});

describe("the signed-in person, named apart", () => {
  it("only when someone else was picked", () => {
    expect(signedInOther(picked)).toBe("Mona Adel");
  });

  it("not when the signed-in person picked themselves, nor when nobody was picked", () => {
    expect(signedInOther(order({ sold_by: "u-mona", sold_by_name: "Mona Adel" }))).toBeNull();
    expect(signedInOther(order())).toBeNull();
    expect(signedInOther({ teller_id: "u-mona", teller_name: "Mona Adel" })).toBeNull();
  });
});

describe("the orders list's Teller column", () => {
  it("shows the picked name, and the signed-in one when nobody was picked", () => {
    const rows = [picked, order({ id: "o2", teller_name: "Youssef Nabil", teller_id: "u-youssef" })];
    render(<DataTable columns={[tellerColumn(t)]} data={rows} getRowId={(r) => r.id} />);
    expect(screen.getByRole("columnheader", { name: "Teller" })).toBeInTheDocument();
    const cells = screen.getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toEqual(["Karim Saleh", "Youssef Nabil"]);
    expect(screen.queryByText("Mona Adel")).not.toBeInTheDocument();
  });
});

/**
 * A sale split across the people who served it (`serve_shares`): each person's
 * part of every figure, listed by the API largest share first with the lead
 * person (`sold_by`) at the head.
 */
describe("a sale split across the people who served it", () => {
  const share = (person: string, name: string | null, over: Record<string, number> = {}) => ({
    person,
    name,
    units: 2,
    subtotal: 9000,
    discount: 0,
    tax: 1260,
    service_charge: 0,
    delivery_fee: 0,
    total: 10260,
    tip: 0,
    refunded: 0,
    ...over,
  });
  const split = order({
    sold_by: "u-karim",
    sold_by_name: "Karim Saleh",
    serve_shares: [share("u-karim", "Karim Saleh", { tip: 300 }), share("u-sara", "Sara Ali", { total: 8949, tip: 700 })],
  });

  it("names everyone, in the order the API lists them", () => {
    expect(sellerName(split)).toBe("Karim Saleh, Sara Ali");
    expect(servers(split).map((p) => p.person)).toEqual(["u-karim", "u-sara"]);
  });

  it("joins the names the Arabic way in Arabic", async () => {
    const i18n = (await import("@/i18n")).default;
    await i18n.changeLanguage("ar");
    try {
      expect(sellerName(split)).toBe("Karim Saleh، Sara Ali");
    } finally {
      await i18n.changeLanguage("en");
    }
  });

  it("is one person's sale when there are no shares, an empty list, or a single share", () => {
    expect(sellerName(order({ sold_by: "u-karim", sold_by_name: "Karim Saleh", serve_shares: null }))).toBe("Karim Saleh");
    expect(sellerName(order({ sold_by: "u-karim", sold_by_name: "Karim Saleh", serve_shares: [] }))).toBe("Karim Saleh");
    const single = order({ sold_by: "u-karim", sold_by_name: "Karim Saleh", serve_shares: [share("u-karim", "Karim Saleh")] });
    expect(sellerName(single)).toBe("Karim Saleh");
    expect(servers(single)).toEqual([]);
  });

  it("falls back to the picked person when a share has lost its name", () => {
    const gone = order({ sold_by: "u-karim", sold_by_name: "Karim Saleh", serve_shares: [share("u-karim", "Karim Saleh"), share("u-x", null)] });
    expect(sellerName(gone)).toBe("Karim Saleh");
  });

  it("names the signed-in person apart only when they are not one of the people", () => {
    expect(signedInOther(split)).toBe("Mona Adel");
    const withMona = order({ ...split, serve_shares: [share("u-karim", "Karim Saleh"), share("u-mona", "Mona Adel")] });
    expect(signedInOther(withMona)).toBeNull();
  });

  it("says who served a line: one name for a whole line, names with units for a divided one", () => {
    expect(servedByText([{ person: "u-karim", name: "Karim Saleh", units: 3 }])).toBe("Karim Saleh");
    expect(
      servedByText([
        { person: "u-karim", name: "Karim Saleh", units: 2 },
        { person: "u-sara", name: "Sara Ali", units: 1 },
      ]),
    ).toBe("Karim Saleh 2 · Sara Ali 1");
    expect(servedByText([])).toBeNull();
    expect(servedByText(undefined)).toBeNull();
    expect(servedByText(null)).toBeNull();
  });

  it("lists the tip by person, leaving out anyone who took none", () => {
    expect(tipShares(split)).toEqual([
      { person: "u-karim", name: "Karim Saleh", tip: 300 },
      { person: "u-sara", name: "Sara Ali", tip: 700 },
    ]);
    expect(tipShares(order({ ...split, serve_shares: [share("u-karim", "Karim Saleh", { tip: 1000 }), share("u-sara", "Sara Ali")] }))).toEqual([
      { person: "u-karim", name: "Karim Saleh", tip: 1000 },
    ]);
    expect(tipShares(order())).toEqual([]);
  });

  it("shows in the orders list's Teller column", () => {
    render(<DataTable columns={[tellerColumn(t)]} data={[split]} getRowId={(r) => r.id} />);
    expect(screen.getAllByRole("cell").map((c) => c.textContent)).toEqual(["Karim Saleh, Sara Ali"]);
  });
});
