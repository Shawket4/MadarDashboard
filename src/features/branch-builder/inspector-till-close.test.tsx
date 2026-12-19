/**
 * The branch inspector's "Till report after close" control (Release D, A1):
 * Follow the business / Show / Hide. It edits the plan draft; the save puts
 * the value at the top level of the request (see api.test.ts).
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/app/link", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/data/api/generated/api", () => ({ useCreateCode: vi.fn() }));
vi.mock("@/data/api/query", () => ({ queryClient: { invalidateQueries: vi.fn() } }));

await import("@/i18n");
const { stubSelectDom } = await import("@/test/pager");
const { Inspector } = await import("./inspector");
const { EMPTY_PLAN } = await import("./plan");
type Plan = import("./plan").Plan;

stubSelectDom();

// Every plan the draft holds, newest last (reported from an effect: a render
// must not write outside the component).
const seen = vi.fn<(p: Plan) => void>();
const latest = (): Plan => seen.mock.calls.at(-1)?.[0] ?? EMPTY_PLAN;

function Harness({ start, org }: { start: Plan; org: "show" | "hide" }) {
  const [plan, setPlan] = useState(start);
  useEffect(() => {
    seen(plan);
  }, [plan]);
  return (
    <Inspector
      branchId="b1"
      plan={plan}
      selection={new Set()}
      editable
      change={(edit) => setPlan(edit)}
      onSelect={() => {}}
      onRemove={() => {}}
      problems={[]}
      categories={[]}
      registered={[]}
      savedSlots={new Set()}
      openItems={new Map()}
      itemOverrides={new Map()}
      orgChitRule="auto_after_receipt"
      orgTillCloseRule={org}
    />
  );
}

const select = () => screen.getByRole("combobox", { name: "Till report after close" });
const pick = async (user: ReturnType<typeof userEvent.setup>, name: RegExp) => {
  await act(async () => {
    fireEvent.keyDown(select(), { key: "Enter" });
    await new Promise((r) => setTimeout(r, 0));
  });
  await user.click(await screen.findByRole("option", { name }));
  await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
};

describe("Inspector: till report after close", () => {
  it("follows the business by default, naming its rule and what it does", () => {
    render(<Harness start={{ ...EMPTY_PLAN, till_close_report: null }} org="show" />);
    expect(select()).toHaveTextContent("Follow the business: show");
    expect(screen.getByText(/Follows the business: the till shows its report/)).toBeInTheDocument();
    expect(screen.getByText(/Hide needs POS/)).toBeInTheDocument();
  });

  it("follow to Hide puts hide in the draft, and back to follow puts null", async () => {
    const user = userEvent.setup();
    render(<Harness start={{ ...EMPTY_PLAN, till_close_report: null }} org="show" />);
    await pick(user, /^Hide$/);
    expect(latest().till_close_report).toBe("hide");
    expect(screen.getByText(/Hidden: the till shows “Till closed”/)).toBeInTheDocument();
    await pick(user, /^Follow the business/);
    expect(latest().till_close_report).toBeNull();
  });

  it("an untouched draft keeps what it loaded with", () => {
    render(<Harness start={{ ...EMPTY_PLAN, till_close_report: "show" }} org="hide" />);
    expect(select()).toHaveTextContent("Show");
    expect(screen.getByText(/Shown: the till shows its report/)).toBeInTheDocument();
    expect(latest().till_close_report).toBe("show");
  });
});
