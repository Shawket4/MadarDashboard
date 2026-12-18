/**
 * The Items page's add-on dialog lists every group the groups list shows,
 * untyped ones too (their options' recipes can be set here): the old filter
 * that hid groups with no `legacy_addon_type` is gone.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GroupOut } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  return { ...real, useCan: () => false };
});

const listed = (id: string, name: string, over: Partial<GroupOut> = {}): GroupOut => ({
  id,
  org_id: "org-1",
  name,
  name_translations: {},
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 0,
  is_active: true,
  legacy_addon_type: "extra",
  effect: "adds",
  options: [],
  ...over,
});

let groups: GroupOut[] = [];
vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: { method?: string; url?: string }) => {
    if (config.method === "GET" && config.url === "/modifier-groups") return groups;
    return [];
  },
}));

const i18n = (await import("@/i18n")).default;
const { AddonDialog } = await import("./addon-dialog");

beforeEach(async () => {
  groups = [listed("g-typed", "Extras"), listed("g-untyped", "Shared sauces", { legacy_addon_type: null })];
  await i18n.changeLanguage("en");
});

describe("the add-on dialog's group list", () => {
  it("offers a group with no legacy type beside the typed ones", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <AddonDialog orgId="org-1" addon={null} open onOpenChange={vi.fn()} />
      </QueryClientProvider>,
    );
    const trigger = await screen.findByRole("combobox");
    // Wait until the groups have landed, then open the list.
    await waitFor(() => expect(trigger).toBeEnabled());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(await screen.findByRole("option", { name: "Extras" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Shared sauces" })).toBeInTheDocument();
  });
});
