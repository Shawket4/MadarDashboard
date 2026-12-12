/**
 * WEB-U15: the availability tab builds each person's and device's allow-list afresh on every render
 * (`allowListFor`), and the editor reset its form whenever that object changed identity. So saving one card
 * (its pending state re-renders the tab) or any refetch wiped the unsaved toggles in every other card.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { AllowListEditor } = await import("./allow-list-editor");

const methods = [
  { id: "cash", name: "Cash" },
  { id: "card", name: "Card" },
];

describe("AllowListEditor keeps what is being edited (WEB-U15)", () => {
  const card = (value: { restricted: boolean; payment_method_ids: string[] }) => (
    <AllowListEditor title="Mona" idPrefix="user-mona" value={value} methods={methods} onSave={vi.fn()} />
  );

  it("an equal list built afresh (a re-render, a refetch) leaves the unsaved toggles alone", async () => {
    const u = userEvent.setup();
    const { rerender } = render(card({ restricted: false, payment_method_ids: [] }));
    const restrict = screen.getByRole("switch", { name: "Restrict methods" });
    await u.click(restrict);
    expect(restrict).toBeChecked();
    rerender(card({ restricted: false, payment_method_ids: [] }));
    expect(screen.getByRole("switch", { name: "Restrict methods" })).toBeChecked();
  });

  it("a list that really changed is shown", async () => {
    const { rerender } = render(card({ restricted: false, payment_method_ids: [] }));
    rerender(card({ restricted: true, payment_method_ids: ["cash"] }));
    expect(screen.getByRole("switch", { name: "Restrict methods" })).toBeChecked();
    expect(screen.getByText("1 selected")).toBeInTheDocument();
  });
});
