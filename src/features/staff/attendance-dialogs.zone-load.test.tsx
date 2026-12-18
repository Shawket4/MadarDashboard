/**
 * WEB-U6: a dialog never saves a punch in a clock it has not got yet. Until
 * the branch list has loaded, a record's branch zone is unknown (the page's
 * zone stood in for it), so a stamp typed then was read in the wrong clock.
 * Save waits for the branch's own zone.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const branches = { data: undefined as unknown, isLoading: true };

vi.mock("./date-time-field", () => ({
  DateTimeField: ({ id, value, onChange }: { id?: string; value: string; onChange: (v: string) => void }) => (
    <input id={id} type="datetime-local" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/data/api/generated/api", () => ({
  useListBranches: () => ({ ...branches, isFetching: false, error: null, refetch: vi.fn() }),
  useListEmployees: () => ({ data: [], isLoading: false }),
  useListWorkShifts: () => ({ data: [], isLoading: false }),
  useListAttendance: () => ({ data: [], isLoading: false }),
  correctRecord: vi.fn(),
  createManualRecord: vi.fn(),
}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "o1" }));

const record = {
  id: "r1", org_id: "o1", employee_id: "e1", employee_name: "Laila Hassan", branch_id: "b2", work_shift_id: null,
  work_shift_name: null, business_date: "2026-09-22", status: "present", check_in_at: "2026-09-22T00:00:00Z",
  check_in_method: "manual", check_out_at: null, check_out_method: null, check_in_distance_meters: null,
  late_minutes: 0, early_leave_minutes: 0, overtime_minutes: 0, worked_minutes: 0, is_manual: true,
  tracking_off: false, status_overridden: false, created_at: "2026-09-22T00:00:00Z", updated_at: "2026-09-22T00:00:00Z",
};

// Imported once, outside the test: the dialogs' module graph is large, and transforming it inside
// the test ran past the 5 s test timeout on a busy machine (nothing was waiting on the dialog).
const { CorrectRecordDialog } = await import("./attendance-dialogs");

describe("attendance dialogs wait for the branch's clock (WEB-U6)", () => {
  it("Save waits until the branch list (and its zone) has loaded", async () => {
    const ui = () => (
      <QueryClientProvider client={new QueryClient()}>
        <CorrectRecordDialog record={record as never} onOpenChange={() => {}} />
      </QueryClientProvider>
    );
    const view = render(ui());
    expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
    expect(screen.queryByDisplayValue(/^2026-09-22T/), "no stamp shown in a guessed clock").toBeNull();
    branches.data = [{ id: "b2", name: "Tokyo", timezone: "Asia/Tokyo" }];
    branches.isLoading = false;
    view.rerender(ui());
    expect(screen.getByRole("button", { name: /save/i })).toBeEnabled();
    // 00:00Z is 09:00 on the Tokyo branch's clock, not the page's.
    expect(screen.getByDisplayValue("2026-09-22T09:00")).toBeInTheDocument();
  });
});
