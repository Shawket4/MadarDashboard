/**
 * The choice-group editor's "Takes out": an option that takes an ingredient out
 * of the drink ("Without cashews", `removes_ingredient_id`).
 *
 * The requests are the real generated ones, caught at the transport, so what
 * is pinned is what goes on the wire: a new option carries the ingredient, a
 * changed one is patched (and "Nothing" sends `null`), an unchanged one is not
 * written, and a swap group does not offer the picker.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GroupOptionOut, GroupOut, OrgIngredient } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn().mockResolvedValue(true) }));

const ingredient = (id: string, name: string): OrgIngredient =>
  ({ id, name, unit: "g", category_id: "c-1", category_name: "Nuts", category_slug: "nuts", is_active: true }) as OrgIngredient;
const CATALOG = [ingredient("i-cashews", "Cashews"), ingredient("i-almonds", "Almonds")];

const option = (over: Partial<GroupOptionOut> = {}): GroupOptionOut => ({
  id: "o-1",
  name: "Without cashews",
  name_translations: {},
  price: 0,
  is_active: true,
  is_default: false,
  sort: 0,
  recipe: [],
  removes_ingredient_id: "i-cashews",
  ...over,
});
const group = (over: Partial<GroupOut> = {}): GroupOut => ({
  id: "g-1",
  org_id: "org-1",
  name: "Sash Addons",
  name_translations: {},
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 0,
  is_active: true,
  legacy_addon_type: "sash_addons",
  effect: "adds",
  options: [option()],
  ...over,
});

const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string) => calls.filter((c) => c.method === method && c.url === url);

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    if (method === "GET" && url === "/inventory/orgs/org-1/catalog") return CATALOG;
    if (method === "GET") return [];
    if (method === "POST" && url === "/modifier-groups/g-1/options") return option({ id: "o-new", ...(config.data as object) });
    if (method === "PATCH" && url === "/modifier-groups/g-1") return { ...group(), ...(config.data as object) };
    return {};
  },
}));

const i18n = (await import("@/i18n")).default;
const { GroupEditorDialog } = await import("./group-editor-dialog");

const mount = (g: GroupOut) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GroupEditorDialog orgId="org-1" group={g} open onOpenChange={vi.fn()} />
    </QueryClientProvider>,
  );
const pickers = () => screen.queryAllByRole("combobox", { name: "Takes out" });
const choose = async (picker: HTMLElement, label: string | RegExp) => {
  fireEvent.click(picker);
  fireEvent.click(await screen.findByRole("option", { name: label }));
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));

beforeEach(async () => {
  calls.length = 0;
  await i18n.changeLanguage("en");
});

describe("the group editor: takes out", () => {
  it("shows what an option takes out, and an unchanged option is not written", async () => {
    mount(group());
    await waitFor(() => expect(pickers()[0]).toHaveTextContent("Cashews"));
    save();
    await waitFor(() => expect(sent("PATCH", "/modifier-groups/g-1")).toHaveLength(1));
    expect(sent("PATCH", "/modifier-options/o-1")).toHaveLength(0);
  });

  it("Nothing clears it: the option is patched with null", async () => {
    mount(group());
    await waitFor(() => expect(pickers()[0]).toHaveTextContent("Cashews"));
    await choose(pickers()[0], "Nothing");
    save();
    await waitFor(() => expect(sent("PATCH", "/modifier-options/o-1")).toHaveLength(1));
    expect(sent("PATCH", "/modifier-options/o-1")[0].data).toMatchObject({ removes_ingredient_id: null });
  });

  it("a new option is created with the ingredient it takes out", async () => {
    mount(group({ options: [] }));
    fireEvent.click(await screen.findByRole("button", { name: "Add option" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. Oat"), { target: { value: "Without almonds" } });
    await waitFor(() => expect(pickers()).toHaveLength(1));
    await choose(pickers()[0], /^Almonds/);
    save();
    await waitFor(() => expect(sent("POST", "/modifier-groups/g-1/options")).toHaveLength(1));
    expect(sent("POST", "/modifier-groups/g-1/options")[0].data).toMatchObject({
      name: "Without almonds",
      price: 0,
      removes_ingredient_id: "i-almonds",
    });
  });

  it("a swap group does not offer it", async () => {
    mount(group({ effect: "swaps", swap_category_id: "c-1", options: [option({ replaces_ingredient_id: "i-almonds" })] }));
    expect(await screen.findByText("Uses ingredient")).toBeInTheDocument();
    expect(pickers()).toHaveLength(0);
  });

  it("is worded in Arabic", async () => {
    await i18n.changeLanguage("ar");
    mount(group());
    expect(await screen.findByRole("combobox", { name: "يحذف من المشروب" })).toBeInTheDocument();
  });
});
