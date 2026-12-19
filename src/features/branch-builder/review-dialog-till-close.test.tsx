/**
 * The branch plan's save review (Release D, A1): a change to the branch's own
 * till-report rule alone is named, not reported as "only positions changed".
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await import("@/i18n");
const { ReviewDialog } = await import("./dialogs");
const { EMPTY_PLAN } = await import("./plan");
type Plan = import("./plan").Plan;

const open = (before: Plan, after: Plan) =>
  render(
    <ReviewDialog
      open
      onOpenChange={vi.fn()}
      before={before}
      after={after}
      firstSave={false}
      routingNow="off"
      openItems={new Map()}
      saving={false}
      onConfirm={vi.fn()}
      orgTillCloseRule="show"
    />,
  );

describe("ReviewDialog: the till report rule", () => {
  it("names a till-report change from following the business to Hide", () => {
    open({ ...EMPTY_PLAN, till_close_report: null }, { ...EMPTY_PLAN, till_close_report: "hide" });
    expect(screen.getByText("Till report")).toBeInTheDocument();
    expect(screen.getByText("Follow the business: show")).toBeInTheDocument();
    expect(screen.getByText("Hide")).toBeInTheDocument();
    expect(screen.queryByText("Only positions on the canvas changed.")).toBeNull();
  });

  it("says only positions changed when nothing else did", () => {
    open({ ...EMPTY_PLAN, till_close_report: "hide" }, { ...EMPTY_PLAN, till_close_report: "hide" });
    expect(screen.queryByText("Till report")).toBeNull();
    expect(screen.getByText("Only positions on the canvas changed.")).toBeInTheDocument();
  });
});
