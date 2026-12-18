import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Cap } from "@/generated/capabilities";

let held: string[] = [];

const GROUPS = [
  {
    id: "g-1",
    org_id: "org-1",
    name: "Milk",
    name_translations: { ar: "الحليب" },
    selection_type: "single",
    min_selections: 1,
    max_selections: 1,
    is_required: true,
    sort: 0,
    is_active: true,
    legacy_addon_type: "milk_type",
    effect: "swaps",
    options: [],
  },
];

vi.mock("../choices/use-choices-api", () => ({ useChoicesApiAvailable: () => false }));
vi.mock("@/data/api/generated/api", () => ({
  useListGroups: () => ({ data: GROUPS, isLoading: false, refetch: vi.fn() }),
  patchGroup: vi.fn(),
  deleteGroup: vi.fn(),
}));
vi.mock("@/data/authz/use-authz", async () => {
  const real = await vi.importActual<typeof import("@/data/authz/use-authz")>("@/data/authz/use-authz");
  const authz = () =>
    real.authzFrom({ user_id: "u", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: held, ask_manager: [], limits: {} } as never);
  return { ...real, useAuthz: authz, useCan: (cap: string) => authz().can(cap as never) };
});
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({}) }));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/components/app/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("./use-group-usage", () => ({ useGroupUsage: () => ({ byGroup: new Map(), countOf: () => 0, isLoading: false }) }));
vi.mock("./group-editor-dialog", () => ({ GroupEditorDialog: () => null }));
vi.mock("./group-usage-dialog", () => ({ GroupUsageDialog: () => null }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { GroupsPage } = await import("./groups-page");

describe("GroupsPage permissions", () => {
  beforeEach(() => {
    held = [];
  });

  it("read-only users see the groups but no edit controls", () => {
    held = [Cap.menuItemsRead];
    render(<GroupsPage />);
    expect(screen.getByText("Milk")).toBeInTheDocument();
    expect(screen.queryByText("New group")).toBeNull();
    expect(screen.queryByLabelText("Delete")).toBeNull();
    expect(screen.queryByLabelText("Move up")).toBeNull();
    expect(screen.queryByLabelText(/to reorder/)).toBeNull();
  });

  it("editors get create, reorder and delete", () => {
    held = [Cap.menuItemsRead, Cap.menuItemsEdit];
    render(<GroupsPage />);
    expect(screen.getByText("New group")).toBeInTheDocument();
    expect(screen.getByLabelText("Delete")).toBeInTheDocument();
    expect(screen.getByLabelText("Move up")).toBeInTheDocument();
    expect(screen.getByLabelText("Drag Milk to reorder")).toBeInTheDocument();
  });
});

const EXTRAS = {
  id: "g-2",
  org_id: "org-1",
  name: "Extras",
  name_translations: null,
  selection_type: "multiple",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort: 1,
  is_active: true,
  legacy_addon_type: "extra",
  effect: "adds",
  options: [],
};

describe("GroupsPage effect badge (W2, MENU-GRP-008)", () => {
  it("fills a swap group's effect badge in the primary ink; other effects stay plain", () => {
    held = [Cap.menuItemsRead];
    GROUPS.push(EXTRAS as never);
    try {
      render(<GroupsPage />);
    } finally {
      GROUPS.pop();
    }
    const swap = screen.getByText("Swaps the drink's milk");
    expect(swap).toHaveClass("bg-primary", "text-primary-foreground");
    expect(swap).not.toHaveClass("bg-secondary");
    const adds = screen.getByText("Adds ingredients");
    expect(adds).toHaveClass("bg-secondary");
    expect(adds).not.toHaveClass("bg-primary");
  });
});

describe("GroupsPage: which groups are listed", () => {
  it("lists a reusable group that carries no legacy type, and never an item's own options", () => {
    held = [Cap.menuItemsRead];
    // Made outside this page (the API, an import): reusable, but with no type.
    GROUPS.push({ ...EXTRAS, id: "g-untyped", name: "House extras", legacy_addon_type: null, is_item_options: false } as never);
    // An item's private Options set: edited in the item's own editor.
    GROUPS.push({ ...EXTRAS, id: "g-private", name: "Latte options", legacy_addon_type: null, is_item_options: true } as never);
    try {
      render(<GroupsPage />);
    } finally {
      GROUPS.pop();
      GROUPS.pop();
    }
    expect(screen.getByText("House extras")).toBeInTheDocument();
    expect(screen.queryByText("Latte options")).not.toBeInTheDocument();
  });
});

describe("GroupsPage dose label", () => {
  it("marks a dose group with its range and unit, and no other group", () => {
    held = [Cap.menuItemsRead];
    const DOSE = { ...EXTRAS, id: "g-3", name: "Coffee dose", sort: 2, amount: { min: 0, max: 20, step: 1, default: 14, unit: "g" } };
    GROUPS.push(EXTRAS as never, DOSE as never);
    try {
      render(<GroupsPage />);
    } finally {
      GROUPS.length = 1;
    }
    const label = screen.getByText("Dose 0–20 g");
    expect(label.closest("li")).toHaveTextContent("Coffee dose");
    expect(screen.getAllByText(/^Dose /)).toHaveLength(1);
  });

  it("an ordinary list carries no dose label", () => {
    held = [Cap.menuItemsRead];
    render(<GroupsPage />);
    expect(screen.queryByText(/^Dose /)).toBeNull();
  });
});
