/**
 * No feature probe: the choice editor always opens (the backend deploys first),
 * on the groups page ("New", edit) and in Studio ("New group"), and nothing asks
 * `GET /choice-templates` merely by rendering the page.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap } from "@/generated/capabilities";

Element.prototype.scrollIntoView ??= () => {};

const templatesMock = vi.fn(() => ({ isSuccess: true, data: [] }));
const GROUPS = [{ id: "g-1", org_id: "org-1", name: "Milk", sort: 0, options: [] }];
let search: Record<string, string> = {};
let held: string[] = [];
const createMock = vi.fn();
const putMock = vi.fn();

vi.mock("@/data/api/generated/api", async () => ({
  ...(await vi.importActual<object>("@/data/api/generated/api")),
  useListChoiceTemplates: () => templatesMock(),
  useListGroups: () => ({ data: GROUPS, isLoading: false, refetch: vi.fn() }),
  useCreateChoice: () => ({ mutateAsync: createMock, isPending: false }),
  usePutChoice: () => ({ mutateAsync: putMock, isPending: false }),
}));
vi.mock("@/data/api/custom-instance", () => ({ customInstance: async () => [] }));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const authz = () =>
    real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} } as never);
  return { ...real, useAuthz: authz, useCan: (cap: string) => held.includes(cap) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => search }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/components/app/link", () => ({ Link: (p: { children: ReactNode }) => createElement("a", null, p.children) }));
vi.mock("../groups/use-group-usage", () => ({ useGroupUsage: () => ({ byGroup: new Map(), countOf: () => 0, isLoading: false }) }));
vi.mock("../groups/group-usage-dialog", () => ({ GroupUsageDialog: () => null }));
vi.mock("./choice-editor-dialog", () => ({ ChoiceEditorDialog: () => createElement("div", null, "NEW EDITOR") }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { useSaveChoice } = await import("./use-choices-api");
const { GroupsPage } = await import("../groups/groups-page");
const { SectionModifiers } = await import("../studio/section-modifiers");

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrap = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: client() }, children);

beforeEach(() => {
  templatesMock.mockClear();
  search = {};
  held = [Cap.menuItemsRead, Cap.menuItemsEdit];
});

describe("the groups page", () => {
  it("opens the choice editor for New", () => {
    search = { edit: "new" };
    render(createElement(GroupsPage), { wrapper: wrap });
    expect(screen.getByText("NEW EDITOR")).toBeInTheDocument();
  });

  it("opens the choice editor to edit a group", () => {
    search = { edit: "g-1" };
    render(createElement(GroupsPage), { wrapper: wrap });
    expect(screen.getByText("NEW EDITOR")).toBeInTheDocument();
  });

  it("opens no editor, and asks nothing of /choice-templates, when merely rendered", () => {
    render(createElement(GroupsPage), { wrapper: wrap });
    expect(screen.queryByText("NEW EDITOR")).toBeNull();
    expect(templatesMock).not.toHaveBeenCalled();
  });
});

describe("Studio's Choices section", () => {
  it("opens the choice editor for New group, and asks nothing of /choice-templates before that", () => {
    render(createElement(SectionModifiers, { orgId: "org-1", itemId: "m-1", attached: [], setAttached: vi.fn(), sizes: [] }), {
      wrapper: wrap,
    });
    expect(templatesMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /New group/ }));
    expect(screen.getByText("NEW EDITOR")).toBeInTheDocument();
  });
});

describe("useSaveChoice (sweep T4)", () => {
  const doc = { name: "Sugar", kind: "amount", is_active: true, sort: 0, stock: { effect: "none" }, options: [], used_on: [], branches: [], prices: [] } as never;

  it("sends a client_ref with a create, and the SAME one when the create is pressed again after a lost answer", async () => {
    createMock.mockReset().mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce({ id: "c1" });
    const { result } = renderHook(() => useSaveChoice(), { wrapper: wrap });
    await expect(result.current.save(doc)).rejects.toThrow("timeout");
    await result.current.save(doc);
    const [first, again] = createMock.mock.calls.map((c) => (c[0] as { data: { client_ref?: string } }).data.client_ref);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(again).toBe(first);
  });

  it("a saved create spends its key; an edit (PUT) carries none", async () => {
    createMock.mockReset().mockResolvedValue({ id: "c1" });
    putMock.mockReset().mockResolvedValue({ id: "c1" });
    const { result } = renderHook(() => useSaveChoice(), { wrapper: wrap });
    await result.current.save(doc);
    await result.current.save(doc);
    const [one, two] = createMock.mock.calls.map((c) => (c[0] as { data: { client_ref?: string } }).data.client_ref);
    expect(two).not.toBe(one);
    await result.current.save({ ...(doc as object), id: "c1" } as never);
    expect((putMock.mock.calls[0][0] as { data: { client_ref?: string } }).data.client_ref).toBeUndefined();
  });
});
