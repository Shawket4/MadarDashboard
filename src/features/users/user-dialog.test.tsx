/**
 * A PIN and an email + password are INDEPENDENT credentials, not alternatives.
 * The dialog used to pick one by role, so an owner or a branch manager could
 * never be given a PIN — which is why two people in production cannot sign in
 * on a tablet even though architecture E says they may work a till
 * (POS_SIGNIN_OVERHAUL.md §5.4). Both fields must be offered to every role, and
 * both must reach the API when they are filled in.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";

import { toast } from "@/components/ui/toast";

const createUser = vi.fn().mockResolvedValue({});
const updateUser = vi.fn().mockResolvedValue({});
const suggestPin = vi.fn().mockResolvedValue({ pin: "402913" });
vi.mock("@/data/api/generated/api", () => ({
  createUser: (...a: unknown[]) => createUser(...a),
  updateUser: (...a: unknown[]) => updateUser(...a),
  suggestPin: (...a: unknown[]) => suggestPin(...a),
  useListOrgs: () => ({ data: [] }),
}));
vi.mock("./util", () => ({ invalidateUsers: vi.fn() }));
let me: { id: string; role: string } = { id: "me", role: "org_admin" };
vi.mock("@/data/stores/auth.store", () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ user: me }),
}));

await import("@/i18n");
const { UserDialog, rolesOffered, roleChoices } = await import("./user-dialog");
const { stubSelectDom } = await import("@/test/pager");
stubSelectDom();

beforeEach(() => {
  me = { id: "me", role: "org_admin" };
  createUser.mockClear();
  updateUser.mockClear();
});

const open = () =>
  render(<UserDialog orgId="org-1" user={null} open onOpenChange={() => {}} />);

describe("user dialog credentials", () => {
  it("offers a PIN to an owner, not only to till roles", () => {
    // A till role sees the dashboard pair as well as the PIN...
    open();
    expect(screen.getByLabelText(/PIN/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
  });

  it("offers a PIN when editing an owner", () => {
    // ...and an owner sees the PIN as well as the dashboard pair.
    render(
      <UserDialog
        orgId="org-1"
        open
        onOpenChange={() => {}}
        user={
          {
            id: "u1",
            name: "Tasbeeh",
            role: "org_admin",
            is_active: true,
            org_id: "org-1",
          } as never
        }
      />,
    );
    expect(screen.getByLabelText(/PIN/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
  });

  it("sends both credentials when both are filled in", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText(/Full Name/i), "Tasbeeh");
    await user.type(screen.getByLabelText(/PIN/i), "123456");
    await user.type(screen.getByLabelText(/Email/i), "t@example.com");
    await user.type(screen.getByLabelText(/^Password/i), "hunter2hunter2");
    await user.click(screen.getByRole("button", { name: /create/i }));
    await waitFor(() => expect(createUser).toHaveBeenCalled());
    const body = createUser.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(body.pin).toBe("123456");
    expect(body.password).toBe("hunter2hunter2");
    expect(body.email).toBe("t@example.com");
  });

  it("fills the PIN from the server's generator", async () => {
    // The server finds a free PIN by fingerprinting candidates, so the admin
    // never has to guess one that is already taken.
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: /generate/i }));
    await waitFor(() =>
      expect(screen.getByLabelText(/PIN/i)).toHaveValue("402913"),
    );
  });
});

describe("roles offered", () => {
  it("never offers the waiter role on the Free plan (no waiter devices), except to someone who has it", () => {
    expect(rolesOffered("org_admin", undefined, "free")).toEqual(["org_admin", "branch_manager", "teller"]);
    expect(rolesOffered("branch_manager", undefined, "free")).toEqual(["teller"]);
    expect(rolesOffered("org_admin", "waiter", "free")).toContain("waiter");
    expect(rolesOffered("org_admin", undefined, "paid")).toContain("waiter");
    expect(rolesOffered("org_admin", undefined, null)).toContain("waiter");
  });

  it("never gives a new person the kitchen role: a kitchen screen has no account", () => {
    expect(rolesOffered("org_admin", undefined)).not.toContain("kitchen");
    expect(rolesOffered("branch_manager", undefined)).toEqual(["teller", "waiter"]);
    expect(rolesOffered("super_admin", undefined)).not.toContain("kitchen");
  });

  it("keeps the kitchen role for someone who already has it", () => {
    expect(rolesOffered("org_admin", "kitchen")).toContain("kitchen");
    expect(rolesOffered("branch_manager", "kitchen")).toEqual(["teller", "waiter", "kitchen"]);
  });
});

const tasbeeh = { id: "u1", name: "Tasbeeh", role: "org_admin", is_active: true, org_id: "org-1", email: "t@example.com" };
const edit = (user: Record<string, unknown>) =>
  render(<UserDialog orgId="org-1" open onOpenChange={() => {}} user={user as never} />);
const save = async (u: ReturnType<typeof userEvent.setup>) => {
  await u.click(screen.getByRole("button", { name: /save changes/i }));
};
const lastUpdate = () => updateUser.mock.calls.at(-1)?.[1] as Record<string, unknown>;

describe("the Role field", () => {
  it("always offers the person's own role, so it never shows empty", () => {
    expect(roleChoices(["teller", "waiter"], "branch_manager")).toEqual(["branch_manager", "teller", "waiter"]);
    expect(roleChoices(["teller", "waiter"], "teller")).toEqual(["teller", "waiter"]);
    expect(roleChoices(["teller", "waiter"], undefined)).toEqual(["teller", "waiter"]);
  });

  it("shows a branch manager their own role, and cannot be changed when editing yourself", () => {
    me = { id: "m1", role: "branch_manager" };
    edit({ id: "m1", name: "Mona", role: "branch_manager", is_active: true, org_id: "org-1", email: "m@example.com" });
    const role = screen.getByRole("combobox", { name: /role/i });
    expect(role).toHaveTextContent("Branch Manager");
    expect(role).toBeDisabled();
  });

  it("stays open to change when editing someone else", () => {
    edit(tasbeeh);
    expect(screen.getByRole("combobox", { name: /role/i })).toBeEnabled();
  });
});

describe("editing yourself", () => {
  it("hides the Active Account switch and sends neither role nor active flag", async () => {
    const u = userEvent.setup();
    me = { id: "u1", role: "org_admin" };
    edit(tasbeeh);
    expect(screen.queryByText("Active Account")).toBeNull();
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).not.toHaveProperty("role");
    expect(lastUpdate()).not.toHaveProperty("is_active");
    expect(toast.success).toHaveBeenLastCalledWith("User updated");
  });

  it("shows the Active Account switch for someone else, and sends role and active flag", async () => {
    const u = userEvent.setup();
    edit(tasbeeh);
    expect(screen.getByText("Active Account")).toBeInTheDocument();
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).toMatchObject({ role: "org_admin", is_active: true });
  });
});

describe("a new password", () => {
  it("must be at least 8 characters, on edit and on create", async () => {
    const u = userEvent.setup();
    const { unmount } = edit(tasbeeh);
    await u.type(screen.getByLabelText(/^Password/i), "short7c");
    await save(u);
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
    unmount();

    open();
    await u.type(screen.getByLabelText(/Full Name/i), "Tasbeeh");
    await u.type(screen.getByLabelText(/PIN/i), "123456");
    await u.type(screen.getByLabelText(/Email/i), "t@example.com");
    await u.type(screen.getByLabelText(/^Password/i), "1234567");
    await u.click(screen.getByRole("button", { name: /create/i }));
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(createUser).not.toHaveBeenCalled();
  });

  it("counts characters as the server does, not UTF-16 units", async () => {
    const u = userEvent.setup();
    edit(tasbeeh);
    // Four emoji: eight UTF-16 units, four characters.
    await u.type(screen.getByLabelText(/^Password/i), "😀😀😀😀");
    await save(u);
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("asks whether to sign them out of the till only when editing with a password filled in", async () => {
    const u = userEvent.setup();
    const { unmount } = edit(tasbeeh);
    expect(screen.queryByRole("checkbox")).toBeNull();
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    const box = screen.getByRole("checkbox", { name: "Also sign Tasbeeh out of the till" });
    expect(box).not.toBeChecked();
    expect(screen.getByText("Dashboard sessions on other devices end either way.")).toBeInTheDocument();
    unmount();

    // Never on create: a new account has no sessions.
    open();
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("words the question for yourself", async () => {
    const u = userEvent.setup();
    me = { id: "u1", role: "org_admin" };
    edit(tasbeeh);
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    expect(screen.getByRole("checkbox", { name: "Also sign me out of the till" })).toBeInTheDocument();
  });

  it("sends end_till_sessions only when the box is ticked", async () => {
    const u = userEvent.setup();
    const { unmount } = edit(tasbeeh);
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalledTimes(1));
    expect(lastUpdate().password).toBe("longenough");
    expect(lastUpdate()).not.toHaveProperty("end_till_sessions");
    unmount();

    edit(tasbeeh);
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    await u.click(screen.getByRole("checkbox"));
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalledTimes(2));
    expect(lastUpdate().end_till_sessions).toBe(true);
  });

  it("never sends end_till_sessions without a password, even if the box was ticked and the password cleared", async () => {
    const u = userEvent.setup();
    edit(tasbeeh);
    const pw = screen.getByLabelText(/^Password/i);
    await u.type(pw, "longenough");
    await u.click(screen.getByRole("checkbox"));
    await u.clear(pw);
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).not.toHaveProperty("end_till_sessions");
    expect(lastUpdate()).not.toHaveProperty("password");
  });

  it.each([
    [true, false, "Password changed. Your other devices were signed out."],
    [true, true, "Password changed. Your other devices and the till were signed out."],
    [false, false, "Password changed. Tasbeeh was signed out of the dashboard."],
    [false, true, "Password changed. Tasbeeh was signed out of the dashboard and the till."],
  ])("says who was signed out (self %s, till %s)", async (self, till, message) => {
    const u = userEvent.setup();
    if (self) me = { id: "u1", role: "org_admin" };
    edit(tasbeeh);
    await u.type(screen.getByLabelText(/^Password/i), "longenough");
    if (till) await u.click(screen.getByRole("checkbox"));
    await save(u);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.success).toHaveBeenLastCalledWith(message);
  });

  it("toasts the server's refusal in the reader's words", async () => {
    const u = userEvent.setup();
    updateUser.mockRejectedValueOnce(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 409, statusText: "Conflict", headers: {}, config: { headers: new AxiosHeaders() },
        data: { code: "EMAIL_IN_USE", error: "Conflict: Email already in use" },
      }),
    );
    edit(tasbeeh);
    await save(u);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This email is already used by another account."));
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("user dialog name", () => {
  // P1 review S3: a name of only spaces is no name, caught here in the
  // reader's language before the server's NAME_REQUIRED.
  it("refuses a name of only spaces before sending anything", async () => {
    const u = userEvent.setup();
    open();
    await u.type(screen.getByLabelText(/Full Name/i), "   ");
    await u.type(screen.getByLabelText(/PIN/i), "123456");
    await u.type(screen.getByLabelText(/Email/i), "t@example.com");
    await u.type(screen.getByLabelText(/^Password/i), "hunter2hunter2");
    await u.click(screen.getByRole("button", { name: /create/i }));
    expect(await screen.findByText("This field is required")).toBeInTheDocument();
    expect(createUser).not.toHaveBeenCalled();
  });
});

describe("till report after close", () => {
  const hala = { id: "u9", name: "Hala", role: "teller", is_active: true, org_id: "org-1", email: "h@example.com", till_close_report: null };
  const field = () => screen.getByRole("combobox", { name: "Till report after close" });
  const pick = async (u: ReturnType<typeof userEvent.setup>, name: RegExp) => {
    await act(async () => {
      fireEvent.keyDown(field(), { key: "Enter" });
      await new Promise((r) => setTimeout(r, 0));
    });
    await u.click(await screen.findByRole("option", { name }));
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  };

  it("shows for a teller being edited, following the branch, with the version note", () => {
    edit(hala);
    expect(field()).toHaveTextContent("Follow the branch");
    expect(screen.getByText(/Hide needs POS/)).toBeInTheDocument();
  });

  it("shows for a branch manager and an owner (they close tills too), with the follow hint", () => {
    edit({ ...hala, role: "branch_manager" });
    expect(field()).toBeInTheDocument();
    expect(screen.getByText("Follows each branch's setting.")).toBeInTheDocument();
  });

  it("shows for an owner", () => {
    edit(tasbeeh);
    expect(field()).toBeInTheDocument();
  });

  it("does not show for a kitchen person", () => {
    edit({ ...hala, role: "kitchen" });
    expect(screen.queryByRole("combobox", { name: "Till report after close" })).toBeNull();
  });

  it("does not show on create", () => {
    open();
    expect(screen.queryByRole("combobox", { name: "Till report after close" })).toBeNull();
  });

  it("a change to Hide is sent, with the sentence for it", async () => {
    const u = userEvent.setup();
    edit(hala);
    await pick(u, /^Hide$/);
    expect(screen.getByText(/Own setting, it wins: the till shows “Till closed”/)).toBeInTheDocument();
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).toHaveProperty("till_close_report", "hide");
  });

  it("going back to follow sends null", async () => {
    const u = userEvent.setup();
    edit({ ...hala, till_close_report: "show" });
    expect(field()).toHaveTextContent("Show");
    await pick(u, /^Follow the branch/);
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).toHaveProperty("till_close_report", null);
  });

  it("no change sends nothing", async () => {
    const u = userEvent.setup();
    edit({ ...hala, till_close_report: "hide" });
    await save(u);
    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(lastUpdate()).not.toHaveProperty("till_close_report");
  });
});
