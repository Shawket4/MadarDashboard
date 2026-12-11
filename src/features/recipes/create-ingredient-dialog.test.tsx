/**
 * A cost the parser refuses ("-5", "1e-3") is refused out loud, as in the
 * ingredient dialog: it was dropped silently and the ingredient created with
 * no cost (review of WEB-17).
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";

const createCatalogItem = vi.fn().mockResolvedValue({ id: "new" });
vi.mock("@/data/api/generated/api", () => ({
  createCatalogItem: (...a: unknown[]) => createCatalogItem(...a),
  useListIngredientCategories: () => ({ data: [{ id: "cat-1", name: "General", slug: "general" }] }),
}));
vi.mock("./util", () => ({ invalidateRecipes: vi.fn() }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CreateIngredientDialog } = await import("./create-ingredient-dialog");

const mount = () => render(<CreateIngredientDialog orgId="org-1" open onOpenChange={vi.fn()} onCreated={vi.fn()} />);

beforeEach(() => {
  createCatalogItem.mockClear();
});

describe("CreateIngredientDialog cost", () => {
  it.each(["-5", "1e-3"])("refuses %s instead of creating the ingredient without a cost", async (bad) => {
    mount();
    await userEvent.type(screen.getByRole("textbox"), "Salt");
    // As a browser holds it: a number field's value, set whole (typing it key by key in jsdom loses "1e").
    fireEvent.change(screen.getByPlaceholderText("—"), { target: { value: bad } });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(toast.error).toHaveBeenCalledWith("Enter a valid cost");
    expect(createCatalogItem).not.toHaveBeenCalled();
  });

  it("creates with the cost to its fraction of a piastre", async () => {
    mount();
    await userEvent.type(screen.getByRole("textbox"), "Salt");
    await userEvent.type(screen.getByPlaceholderText("—"), "0.004");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(createCatalogItem).toHaveBeenCalled());
    expect((createCatalogItem.mock.calls[0][1] as { cost_per_unit: number }).cost_per_unit).toBe(0.4);
  });
});
