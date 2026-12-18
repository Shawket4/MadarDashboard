/**
 * A save that fails part-way resumes on retry (sweep WEB-19).
 *
 * A group save is several requests (the group, then each option, its order and
 * its recipe). When one fails and the manager presses Save again, what the
 * first attempt created must not be created again: the server has no unique
 * name on options, so a second "Vanilla" appears on the till (one without its
 * recipe), and a new group is made twice.
 *
 * The requests are the real generated ones, caught at the transport.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders, type AxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import type { GroupOut } from "@/data/api/generated/models";

Element.prototype.scrollIntoView ??= () => {};
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn().mockResolvedValue(true) }));

const group = (over: Partial<GroupOut> = {}): GroupOut => ({
  id: "g-1", org_id: "org-1", name: "Syrups", name_translations: {}, selection_type: "multi", min_selections: 0,
  max_selections: null, is_required: false, sort: 0, is_active: true, legacy_addon_type: "syrups", effect: "none", options: [],
  ...over,
});

const calls: AxiosRequestConfig[] = [];
const sent = (method: string, url: string) => calls.filter((c) => c.method === method && c.url === url);
let failNextOptionNamed: string | null = null;
let optionSeq = 0;
/** FDASH-F2: the next group create lands on the server but its answer is lost. */
let loseNextGroupCreate = false;
let listedGroups: GroupOut[] = [];

vi.mock("@/data/api/custom-instance", () => ({
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const { method, url = "" } = config;
    const body = (config.data ?? {}) as Record<string, unknown>;
    if (method === "GET") return url === "/modifier-groups" ? listedGroups : [];
    if (method === "POST" && url === "/modifier-groups") {
      if (loseNextGroupCreate) {
        loseNextGroupCreate = false;
        listedGroups = [group({ id: "g-lost", name: String(body.name), effect: String(body.effect) as GroupOut["effect"] })];
        throw Object.assign(new AxiosError("Network Error", "ERR_NETWORK", { headers: new AxiosHeaders() }), { saveUnconfirmed: true });
      }
      return group({ id: "g-new", name: String(body.name) });
    }
    if (method === "POST" && /^\/modifier-groups\/[^/]+\/options$/.test(url)) {
      if (failNextOptionNamed && body.name === failNextOptionNamed) {
        failNextOptionNamed = null;
        throw new AxiosError("Bad Gateway", "ERR_BAD_RESPONSE", undefined, undefined, {
          status: 502, statusText: "Bad Gateway", headers: {}, config: { headers: new AxiosHeaders() }, data: { error: "Upstream hiccup" },
        });
      }
      optionSeq += 1;
      return { id: `o-${optionSeq}`, name: body.name, name_translations: {}, price: body.price ?? 0, is_active: true, is_default: false, sort: 0, recipe: [] };
    }
    if (method === "PATCH" && url.startsWith("/modifier-groups/")) return { ...group(), id: url.split("/")[2], ...body };
    return {};
  },
}));

const i18n = (await import("@/i18n")).default;
const { GroupEditorDialog } = await import("./group-editor-dialog");

const mount = (g: GroupOut | null) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GroupEditorDialog orgId="org-1" group={g} open onOpenChange={vi.fn()} />
    </QueryClientProvider>,
  );
const addOption = async (name: string) => {
  fireEvent.click(await screen.findByRole("button", { name: "Add option" }));
  const fields = screen.getAllByPlaceholderText("e.g. Oat");
  fireEvent.change(fields[fields.length - 1], { target: { value: name } });
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
const createdNamed = (name: string) =>
  calls.filter((c) => c.method === "POST" && /\/options$/.test(c.url ?? "") && (c.data as { name?: string }).name === name);

beforeEach(async () => {
  calls.length = 0;
  optionSeq = 0;
  failNextOptionNamed = null;
  loseNextGroupCreate = false;
  listedGroups = [];
  await i18n.changeLanguage("en");
});

describe("the group editor: a retry after a partial failure", () => {
  it("does not create an option the first attempt already created", async () => {
    mount(group());
    await addOption("Vanilla");
    await addOption("Hazelnut");
    failNextOptionNamed = "Hazelnut";
    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());

    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(2));
    expect(createdNamed("Vanilla")).toHaveLength(1);
  });

  it("does not create a new group twice", async () => {
    mount(null);
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "Syrups" } });
    await addOption("Vanilla");
    failNextOptionNamed = "Vanilla";
    save();
    await waitFor(() => expect(createdNamed("Vanilla")).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());

    save();
    await waitFor(() => expect(createdNamed("Vanilla")).toHaveLength(2));
    expect(sent("POST", "/modifier-groups")).toHaveLength(1);
    expect(createdNamed("Vanilla").every((c) => c.url === "/modifier-groups/g-new/options")).toBe(true);
  });
});

/*
 * The retry is measured against what the earlier attempt WROTE, not the group
 * as it was opened (review of WEB-19): an option the first attempt created and
 * the manager then removed is deleted; an option the first attempt changed and
 * the manager changed back is written back.
 */
describe("the group editor: a retry undoes what the manager undid", () => {
  it("deletes an option the first attempt created and the manager then removed", async () => {
    mount(group());
    await addOption("Vanilla");
    await addOption("Hazelnut");
    failNextOptionNamed = "Hazelnut";
    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());

    // Vanilla went through as o-1; the manager takes it out again, then saves.
    fireEvent.click(screen.getAllByRole("button", { name: "Remove option" })[0]);
    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(2));
    expect(sent("DELETE", "/modifier-options/o-1")).toHaveLength(1);
  });

  it("writes back an option the first attempt changed and the manager changed back", async () => {
    const vanilla = { id: "o-old", name: "Vanilla", name_translations: {}, price: 1000, is_active: true, is_default: false, sort: 0, recipe: [] };
    mount(group({ options: [vanilla] }));
    const price = await screen.findByDisplayValue("10");
    fireEvent.change(price, { target: { value: "12" } });
    await addOption("Hazelnut");
    failNextOptionNamed = "Hazelnut";
    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    expect(sent("PATCH", "/modifier-options/o-old").map((c) => (c.data as { price?: number }).price)).toEqual([1200]);

    fireEvent.change(screen.getByDisplayValue("12"), { target: { value: "10" } });
    save();
    await waitFor(() => expect(createdNamed("Hazelnut")).toHaveLength(2));
    await waitFor(() =>
      expect(sent("PATCH", "/modifier-options/o-old").map((c) => (c.data as { price?: number }).price)).toEqual([1200, 1000]),
    );
  });
});

/*
 * FDASH-F2 (the Flutter editor's review S2): a new group's create whose answer is lost may have landed.
 * The editor waits for the page's re-read, then looks for it (same name and effect, not known before the
 * attempt): found, it says so and the retry finishes that group instead of making a second one.
 */
describe("the group editor: a new group whose create answer is lost (FDASH-F2)", () => {
  it("finds the group it made and finishes it", async () => {
    mount(null);
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "Syrups" } });
    await addOption("Vanilla");
    loseNextGroupCreate = true;
    save();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("It was saved."));
    await waitFor(() => expect(createdNamed("Vanilla")).toHaveLength(1));
    expect(sent("POST", "/modifier-groups")).toHaveLength(1);
    expect(createdNamed("Vanilla")[0].url).toBe("/modifier-groups/g-lost/options");
  });
});
