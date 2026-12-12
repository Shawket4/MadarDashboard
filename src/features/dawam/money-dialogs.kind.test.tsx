/**
 * WEB-U7: a bonus and a deduction are separate rights (AD-5; the server
 * gates each on its own capability). The pay-line dialog only offers the
 * kind the person may add: holding only one, they were offered the other and
 * got a 403 on Save.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const held = { caps: [] as string[] };

vi.mock("@/data/api/generated/api", () => ({
  useCurrent: () => ({ data: undefined, isLoading: false }),
  useListEmployees: () => ({ data: [{ id: "e1", name: "Sara Ahmed", user_id: "u2" }], isLoading: false }),
  useListBranches: () => ({ data: [], isLoading: false }),
  createAdjustment: vi.fn(),
  recordAdvance: vi.fn(),
  reviewAdvance: vi.fn(),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "o" }));
vi.mock("@/data/authz/use-authz", () => ({
  useAuthz: () => ({
    can: (c: string) => held.caps.includes(c),
    canAny: (...cs: string[]) => cs.some((c) => held.caps.includes(c)),
  }),
}));

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { Cap } = await import("@/generated/capabilities");
const { AdjustmentDialog } = await import("./money-dialogs");

const open = (bonus?: boolean) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdjustmentDialog open onOpenChange={() => {}} userId="e1" bonus={bonus} />
    </QueryClientProvider>,
  );

describe("AdjustmentDialog kind (WEB-U7)", () => {
  it("offers only a deduction to someone who may only deduct", async () => {
    held.caps = [Cap.hrDeductionsCreate];
    open(true);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("radio", { name: "Bonus" })).toBeNull();
    expect(within(dialog).queryByText("% of salary")).toBeNull();
  });

  it("offers only a bonus to someone who may only add bonuses, whatever opened it", async () => {
    held.caps = [Cap.hrAdjustmentsCreate];
    open();
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("radio", { name: "Deduction" })).toBeNull();
    expect(within(dialog).getByText("% of salary")).toBeInTheDocument();
  });

  it("offers both to someone who holds both", async () => {
    held.caps = [Cap.hrAdjustmentsCreate, Cap.hrDeductionsCreate];
    open();
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("radio", { name: "Bonus" })).toBeInTheDocument();
    expect(within(dialog).getByRole("radio", { name: "Deduction" })).toBeInTheDocument();
  });
});
