/**
 * "Who's serving?" (owner, 2026-12-09): a branch follows the business's rule
 * (Settings › Who's serving) unless it keeps its own: Off, At Charge or At
 * handover. "Same as the business" is sent as an explicit null (back to the
 * business's rule), a rule as itself, on every save with the other till
 * settings; a new branch gets the follow-up PATCH's `serve_pick` only when it
 * has its own. The old `pick_teller_at_checkout` is never sent. The hint says
 * what the chosen rule does, warns when At handover meets an order flow that
 * is off, and mentions Dawam only to an org that has Dawam on.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

const patchBranch = vi.fn(async (_id: string, _b: unknown) => ({}));
const createBranch = vi.fn(async (_b: unknown) => ({ id: "new-branch" }));
vi.mock("@/data/api/generated/api", () => ({
  patchBranch: (id: string, b: unknown) => patchBranch(id, b),
  createBranch: (b: unknown) => createBranch(b),
}));
vi.mock("./util", () => ({ invalidateBranches: vi.fn() }));
// A stand-in for the zone picker: a plain select over the options it would offer.
vi.mock("@/components/app/timezone-select", () => ({
  INHERIT_ZONE: "__inherit__",
  TimezoneSelect: ({ value, onChange, inherit }: { value: string | null; onChange: (v: string) => void; inherit?: { label: string } }) => (
    <select aria-label="Zone" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      {inherit ? <option value="__inherit__">{inherit.label}</option> : null}
      {["Africa/Cairo", "Asia/Riyadh", "Europe/London", "Asia/Dubai"].map((z) => (
        <option key={z} value={z}>
          {z}
        </option>
      ))}
    </select>
  ),
}));
let modules: string[] = ["pos", "dawam"];
let currentOrg: { serve_pick?: string } | undefined = { serve_pick: "at_charge" };
vi.mock("@/hooks/use-org-modules", () => ({ useOrgModules: () => modules, useCurrentOrg: () => currentOrg }));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { useAuthStore } = await import("@/data/stores/auth.store");
const { BranchDialog } = await import("./branch-dialog");

const LABEL = "Who's serving?";
const OFF_HINT = "Each sale is credited to whoever is signed in on the till.";
const CHARGE_HINT = "The till asks who's serving before it takes the payment.";
const HANDOVER_HINT =
  "The till takes the payment first and asks who served each order when it is handed over. Online orders are still asked at Charge, and branches with the order flow off ask at Charge.";
const FLOW_OFF = "The order flow is off here, so tills ask at Charge.";
const HINT_DAWAM = "People clocked in on Dawam come first.";

const BRANCH = {
  id: "b1", org_id: "o1", name: "Zamalek", kind: "branch", is_active: true, timezone: "Africa/Cairo",
  address: null, phone: null, printer_brand: null, printer_ip: null, printer_port: null,
  latitude: null, longitude: null, geo_radius_meters: 200, old_bill_hours: 3, standard_float: null,
  created_at: "2026-01-04T08:00:00Z", updated_at: "2026-01-04T08:00:00Z",
};
const branch = (over: Record<string, unknown> = {}) => ({ ...BRANCH, ...over }) as never;

beforeEach(() => {
  patchBranch.mockClear();
  createBranch.mockClear();
  useAuthStore.setState({ user: { id: "u", name: "Owner", role: "org_admin", org_id: "o1" } as never });
  useAuthStore.getState().setPlan("paid", []);
  modules = ["pos", "dawam"];
  currentOrg = { serve_pick: "at_charge" };
});

describe("BranchDialog: who's serving", () => {
  const select = () => screen.getByRole("combobox", { name: LABEL });
  // Radix Select moves focus in timers after it opens and after it closes; let those run inside an act.
  const flushTimers = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  // Opened by keyboard inside an awaited act (user-event's own awaiting runs outside act, so Radix's focus timers
  // and the form's blur updates would land outside it).
  const openSelect = (trigger: HTMLElement) =>
    act(async () => {
      fireEvent.keyDown(trigger, { key: "Enter" });
      await new Promise((r) => setTimeout(r, 0));
    });
  const pick = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await openSelect(select());
    await user.click(await screen.findByRole("option", { name }));
    await flushTimers();
  };

  it("a branch that follows the business loads as \"Same as the business\", naming the business's rule, with that rule's hint", () => {
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: null, serve_pick_effective: "at_charge" })} open onOpenChange={vi.fn()} />);
    expect(select()).toHaveTextContent("Same as the business (At Charge)");
    expect(select()).toHaveAccessibleDescription(new RegExp(`^${CHARGE_HINT}`));
  });

  it("loads each rule of the branch's own", () => {
    for (const [own, label, hint] of [
      ["off", "Off", OFF_HINT],
      ["at_charge", "At Charge", CHARGE_HINT],
      ["at_handover", "At handover", HANDOVER_HINT],
    ] as const) {
      const { unmount } = render(
        <BranchDialog orgId="o1" branch={branch({ serve_pick: own, serve_pick_effective: own, order_flow_enabled: true })} open onOpenChange={vi.fn()} />,
      );
      expect(select(), own).toHaveTextContent(label);
      expect(select(), own).toHaveAccessibleDescription(new RegExp(`^${hint.replace(/\./g, "\\.")}`));
      unmount();
    }
  });

  it("a branch from before the setting follows the business", () => {
    render(<BranchDialog orgId="o1" branch={branch()} open onOpenChange={vi.fn()} />);
    expect(select()).toHaveTextContent("Same as the business (At Charge)");
  });

  it("without the organisation's rule, \"Same as the business\" names the rule the branch resolves to", () => {
    currentOrg = undefined;
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: null, serve_pick_effective: "off" })} open onOpenChange={vi.fn()} />);
    expect(select()).toHaveTextContent("Same as the business (Off)");
  });

  it("with no rule known at all, it is \"Same as the business\" with no parenthesis", () => {
    currentOrg = undefined;
    // A branch with its own rule says nothing of the business's…
    const { unmount } = render(
      <BranchDialog orgId="o1" branch={branch({ serve_pick: "at_handover", serve_pick_effective: "at_handover" })} open onOpenChange={vi.fn()} />,
    );
    expect(select()).toHaveTextContent("At handover");
    unmount();
    // …and neither does a new one, with a hint that says only that it follows it.
    render(<BranchDialog orgId="o1" branch={null} open onOpenChange={vi.fn()} />);
    expect(select()).toHaveTextContent(/^Same as the business$/);
    expect(select()).toHaveAccessibleDescription("Tills here follow the business's rule.");
  });

  it("choosing a rule PATCHes it; the old switch's field is never sent", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: null, serve_pick_effective: "at_charge" })} open onOpenChange={vi.fn()} />);
    await pick(user, "At handover");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalledWith("b1", expect.objectContaining({ serve_pick: "at_handover" })));
    expect(patchBranch.mock.calls[0][1]).not.toHaveProperty("pick_teller_at_checkout");
  });

  it("going back to \"Same as the business\" PATCHes an explicit null", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: "off", serve_pick_effective: "off" })} open onOpenChange={vi.fn()} />);
    await pick(user, "Same as the business (At Charge)");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).toMatchObject({ serve_pick: null });
  });

  it("an unchanged own rule is re-sent as itself", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: "at_charge", serve_pick_effective: "at_charge" })} open onOpenChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalledWith("b1", expect.objectContaining({ serve_pick: "at_charge" })));
  });

  it("a new branch follows the business: the follow-up PATCH carries the till settings but no serve_pick", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={null} open onOpenChange={vi.fn()} />);
    expect(select()).toHaveTextContent("Same as the business (At Charge)");
    await user.type(screen.getByRole("textbox", { name: "Branch Name" }), "Maadi");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled());
    expect(createBranch.mock.calls[0][0]).not.toHaveProperty("serve_pick");
    expect(patchBranch.mock.calls[0][0]).toBe("new-branch");
    expect(patchBranch.mock.calls[0][1]).toMatchObject({ old_bill_hours: 3 });
    expect(patchBranch.mock.calls[0][1]).not.toHaveProperty("serve_pick");
    expect(patchBranch.mock.calls[0][1]).not.toHaveProperty("pick_teller_at_checkout");
  });

  it("a new branch with its own rule gets it in the follow-up PATCH, never in the create", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={null} open onOpenChange={vi.fn()} />);
    await user.type(screen.getByRole("textbox", { name: "Branch Name" }), "Maadi");
    await pick(user, "Off");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalledWith("new-branch", expect.objectContaining({ old_bill_hours: 3, serve_pick: "off" })));
    // The save finishes (busy clears) after the PATCH call: wait for it so no update lands outside the test.
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled());
    expect(createBranch.mock.calls[0][0]).not.toHaveProperty("serve_pick");
  });

  it("a new branch starts on the business's own zone (the scope's), not Cairo's", async () => {
    const { useAppStore } = await import("@/data/stores/app.store");
    const { APP_TZ } = await import("@/data/config/constants");
    useAppStore.getState().setActiveTimezone("Asia/Dubai");
    try {
      const user = userEvent.setup();
      render(<BranchDialog orgId="o1" branch={null} open onOpenChange={vi.fn()} />);
      await user.type(screen.getByRole("textbox", { name: "Branch Name" }), "Jumeirah");
      await user.click(screen.getByRole("button", { name: "Create" }));
      await waitFor(() => expect(createBranch).toHaveBeenCalled());
      expect(createBranch.mock.calls[0][0]).toMatchObject({ timezone: "Asia/Dubai" });
    } finally {
      useAppStore.getState().setActiveTimezone(APP_TZ);
    }
  });

  it("a warehouse never sells: no who's serving", async () => {
    render(<BranchDialog orgId="o1" branch={branch({ kind: "warehouse" })} open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("combobox", { name: LABEL })).toBeNull();
  });

  it("a new warehouse is created with no follow-up PATCH", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={null} defaultKind="warehouse" open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("combobox", { name: LABEL })).toBeNull();
    await user.type(screen.getByRole("textbox", { name: "Warehouse name" }), "Stores");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(createBranch).toHaveBeenCalled());
    expect(patchBranch).not.toHaveBeenCalled();
  });
});

describe("BranchDialog: who's serving at handover needs the order flow", () => {
  const FLOW = "Track orders until they are handed over";

  it("warns when the branch's own At handover meets an order flow that is off, and stops when it is switched on", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: "at_handover", serve_pick_effective: "at_handover" })} open onOpenChange={vi.fn()} />);
    const select = screen.getByRole("combobox", { name: LABEL });
    expect(select).toHaveAccessibleDescription(new RegExp(FLOW_OFF.replace(/\./g, "\\.")));
    await user.click(screen.getByRole("switch", { name: FLOW }));
    expect(select).not.toHaveAccessibleDescription(new RegExp(FLOW_OFF.replace(/\./g, "\\.")));
  });

  it("warns for a branch that follows a business set to At handover", () => {
    currentOrg = { serve_pick: "at_handover" };
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: null, serve_pick_effective: "at_handover" })} open onOpenChange={vi.fn()} />);
    expect(screen.getByRole("combobox", { name: LABEL })).toHaveTextContent("Same as the business (At handover)");
    expect(screen.getByText(FLOW_OFF)).toBeInTheDocument();
  });

  it("no warning for At Charge or Off with the order flow off", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: "at_charge", serve_pick_effective: "at_charge" })} open onOpenChange={vi.fn()} />);
    expect(screen.queryByText(FLOW_OFF)).toBeNull();
    await user.click(screen.getByRole("combobox", { name: LABEL }));
    await user.click(await screen.findByRole("option", { name: "At handover" }));
    expect(screen.getByText(FLOW_OFF)).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: LABEL }));
    await user.click(await screen.findByRole("option", { name: "Off" }));
    expect(screen.queryByText(FLOW_OFF)).toBeNull();
  });
});

describe("BranchDialog: the order flow", () => {
  const FLOW = "Track orders until they are handed over";
  const QR = "Print a tracking QR on the receipt";
  const LATE = "Show an order as late after (minutes)";

  it("is off by default, and its QR and threshold only show once it is on", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({})} open onOpenChange={vi.fn()} />);
    expect(screen.getByRole("switch", { name: FLOW })).not.toBeChecked();
    expect(screen.queryByRole("switch", { name: QR })).toBeNull();
    expect(screen.queryByRole("spinbutton", { name: LATE })).toBeNull();
    await user.click(screen.getByRole("switch", { name: FLOW }));
    expect(screen.getByRole("switch", { name: QR })).not.toBeChecked();
    expect(screen.getByRole("spinbutton", { name: LATE })).toHaveValue(null);
  });

  it("loads a branch's own settings", () => {
    render(
      <BranchDialog
        orgId="o1"
        branch={branch({ order_flow_enabled: true, order_flow_receipt_qr: true, order_flow_late_minutes: 7 })}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("switch", { name: FLOW })).toBeChecked();
    expect(screen.getByRole("switch", { name: QR })).toBeChecked();
    expect(screen.getByRole("spinbutton", { name: LATE })).toHaveValue(7);
  });

  it("PATCHes the switch, the QR and the minutes; blank minutes go as null (the default)", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({})} open onOpenChange={vi.fn()} />);
    await user.click(screen.getByRole("switch", { name: FLOW }));
    await user.click(screen.getByRole("switch", { name: QR }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(patchBranch).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ order_flow_enabled: true, order_flow_receipt_qr: true, order_flow_late_minutes: null }),
      ),
    );
  });

  it("sends the minutes typed, and refuses a number outside the range before any request", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ order_flow_enabled: true })} open onOpenChange={vi.fn()} />);
    const minutes = screen.getByRole("spinbutton", { name: LATE });
    await user.type(minutes, "500");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(minutes).toBeInvalid());
    expect(patchBranch).not.toHaveBeenCalled();
    await user.clear(minutes);
    await user.type(minutes, "12");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(patchBranch).toHaveBeenCalledWith("b1", expect.objectContaining({ order_flow_late_minutes: 12 })),
    );
  });

  it("a warehouse never sells: no order flow", () => {
    render(<BranchDialog orgId="o1" branch={branch({ kind: "warehouse" })} open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("switch", { name: FLOW })).toBeNull();
  });
});

describe("BranchDialog: the who's serving hint and Dawam", () => {
  const open = (own: string | null = "at_charge") =>
    render(<BranchDialog orgId="o1" branch={branch({ serve_pick: own, serve_pick_effective: own ?? "at_charge" })} open onOpenChange={vi.fn()} />);
  const select = () => screen.getByRole("combobox", { name: LABEL });

  it("a Free org (no Dawam on its plan) gets the rule's sentence only, even with a stale module list", () => {
    useAuthStore.getState().setPlan("free", []);
    open();
    expect(select()).toHaveAccessibleDescription(CHARGE_HINT);
    expect(screen.queryByText(new RegExp(HINT_DAWAM))).toBeNull();
  });

  it("a paid org with the Dawam module off gets the rule's sentence only", () => {
    modules = ["pos"];
    open();
    expect(select()).toHaveAccessibleDescription(CHARGE_HINT);
  });

  it("a paid org with Dawam on gets both sentences, as the select's description", () => {
    open();
    expect(select()).toHaveAccessibleDescription(`${CHARGE_HINT} ${HINT_DAWAM}`);
  });

  it("Off never mentions Dawam: nobody is asked", () => {
    open("off");
    expect(select()).toHaveAccessibleDescription(OFF_HINT);
  });

  it("in formal Arabic, with the till's own words", async () => {
    await i18n.changeLanguage("ar");
    try {
      open(null);
      const sel = screen.getByRole("combobox", { name: "من يخدم هذا الطلب؟" });
      expect(sel).toHaveTextContent("مثل النشاط (عند التحصيل)");
      expect(sel).toHaveAccessibleDescription(/قبل تحصيل المبلغ.*دوام/);
    } finally {
      await act(async () => {
        await i18n.changeLanguage("en");
      });
    }
  });
});

/**
 * WEB-U9: the tax override is per field on the server (COALESCE(branch, org) each). A branch with only part
 * of it set (a tax rate, the rest following the business) was "overridden" in the dialog, which filled the
 * rest with its defaults on any save (prices exclusive, no service charge): an inclusive business's branch
 * flipped to exclusive. And the four fields were sent by everyone, though the section is super admin only.
 */
describe("BranchDialog: tax override (WEB-U9)", () => {
  const partial = () => branch({ tax_rate: 0.05, tax_inclusive: null, service_charge_rate: null, service_charge_taxable: null });

  it("someone the tax section is hidden from never writes the tax fields", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={partial()} open onOpenChange={vi.fn()} />);
    expect(screen.queryByText("This branch taxes differently")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    const body = patchBranch.mock.calls[0][1] as Record<string, unknown>;
    for (const k of ["tax_rate", "tax_inclusive", "service_charge_rate", "service_charge_taxable"]) expect(body, k).not.toHaveProperty(k);
  });

  it("a super admin sees the business's figures for the parts the branch does not set, and saving keeps them", async () => {
    useAuthStore.setState({ user: { id: "u", name: "Madar", role: "super_admin", org_id: "o1" } as never });
    currentOrg = { serve_pick: "at_charge", tax_rate: 0.14, tax_inclusive: true, service_charge_rate: 0.12, service_charge_taxable: false } as never;
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={partial()} open onOpenChange={vi.fn()} />);
    expect(screen.getByRole("switch", { name: "Menu prices include tax" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).toMatchObject({
      tax_rate: 0.05,
      tax_inclusive: true,
      service_charge_rate: 0.12,
      service_charge_taxable: false,
    });
  });
});

/**
 * FDASH-U7 (client half): `Branch.timezone` is the EFFECTIVE zone (COALESCE(branch, org)), and every save
 * sent it back, so editing anything on a branch that follows the business's zone pinned that zone on it: a
 * later change of the business's zone no longer moved the branch. A save now sends the zone only when it
 * was changed here (absent leaves it as it is, MadarRust `timezone = COALESCE(NULLIF($5,''), timezone)`).
 */
describe("BranchDialog: the zone (FDASH-U7)", () => {
  it("an edit that does not touch the zone does not send it", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch()} open onOpenChange={vi.fn()} />);
    const name = screen.getByRole("textbox", { name: "Branch Name" });
    await user.clear(name);
    await user.type(name, "Zamalek 2");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).toMatchObject({ name: "Zamalek 2" });
    expect(patchBranch.mock.calls[0][1]).not.toHaveProperty("timezone");
  });
});

/**
 * FDASH-U7 (both halves): the server now says whether a branch follows the business's zone
 * (`timezone_own: null`) and takes an explicit `timezone: null` to go back to it. The picker offers
 * "Same as the business (<zone>)"; a save sends null only to go back, nothing when untouched.
 */
describe("BranchDialog: following the business's zone (FDASH-U7)", () => {
  const zone = () => screen.getByRole("combobox", { name: "Zone" }) as HTMLSelectElement;

  it("a branch that follows the business shows it, and an edit leaves it following", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ timezone: "Asia/Riyadh", timezone_own: null })} open onOpenChange={vi.fn()} />);
    expect(zone().value).toBe("__inherit__");
    expect(screen.getByRole("option", { name: "Same as the business (Asia/Riyadh)" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).not.toHaveProperty("timezone");
  });

  it("a branch with its own zone can go back to the business's: an explicit null", async () => {
    const user = userEvent.setup();
    currentOrg = { serve_pick: "at_charge", timezone: "Asia/Riyadh" } as never;
    render(<BranchDialog orgId="o1" branch={branch({ timezone: "Europe/London", timezone_own: "Europe/London" })} open onOpenChange={vi.fn()} />);
    expect(zone().value).toBe("Europe/London");
    await user.selectOptions(zone(), "__inherit__");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).toMatchObject({ timezone: null });
  });

  it("choosing its own zone on a following branch sends that zone", async () => {
    const user = userEvent.setup();
    render(<BranchDialog orgId="o1" branch={branch({ timezone: "Asia/Riyadh", timezone_own: null })} open onOpenChange={vi.fn()} />);
    await user.selectOptions(zone(), "Asia/Dubai");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patchBranch).toHaveBeenCalled());
    expect(patchBranch.mock.calls[0][1]).toMatchObject({ timezone: "Asia/Dubai" });
  });

  it("an older server that does not say: no such choice, the zone as before", () => {
    render(<BranchDialog orgId="o1" branch={branch({ timezone: "Asia/Riyadh" })} open onOpenChange={vi.fn()} />);
    expect(zone().value).toBe("Asia/Riyadh");
    expect(screen.queryByRole("option", { name: /Same as the business/ })).not.toBeInTheDocument();
  });

  it("a new branch may follow the business from the start: no zone sent", async () => {
    const user = userEvent.setup();
    currentOrg = { serve_pick: "at_charge", timezone: "Asia/Riyadh" } as never;
    render(<BranchDialog orgId="o1" branch={null} open onOpenChange={vi.fn()} />);
    await user.type(screen.getByRole("textbox", { name: "Branch Name" }), "Olaya");
    await user.selectOptions(zone(), "__inherit__");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(createBranch).toHaveBeenCalled());
    expect(createBranch.mock.calls[0][0]).not.toHaveProperty("timezone");
  });
});
