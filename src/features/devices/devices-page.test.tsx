import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { fmtStamp } from "@/lib/format";

import type { Device } from "./api";

await import("@/i18n");
const { DevicesTable } = await import("./devices-page");

const device = (over: Partial<Device>): Device => ({
  id: "d", org_id: "o", branch_id: "b", code: "36B", label: "Counter", kind: "pos", platform: "ios", app_version: "0.7.0",
  first_seen_at: "2026-09-01T00:00:00Z", last_seen_at: "2026-09-13T10:00:00Z", retired_at: null, code_conflict: false, ...over,
});

describe("DevicesTable", () => {
  it("warns only on devices whose code clashes", () => {
    render(<DevicesTable devices={[device({ id: "a", code_conflict: true }), device({ id: "b", code: "12" })]} onEdit={() => {}} />);
    expect(screen.getAllByTestId("device-row")).toHaveLength(2);
    expect(screen.getAllByTestId("code-conflict")).toHaveLength(1);
    expect(screen.getByText(/Another device uses this code|جهاز آخر يستخدم هذا الرمز/)).toBeInTheDocument();
  });

  it("says who keyed a till by signing in on it, and when, under its name", () => {
    const keyedAt = "2026-12-10T08:30:00Z";
    render(
      <DevicesTable
        devices={[
          device({ id: "a", label: "Front till", credential_keyed_by_name: "Karim Saleh", credential_keyed_at: keyedAt }),
          device({ id: "b", label: "Back till", credential_keyed_by_name: null, credential_keyed_at: null }),
        ]}
        onEdit={() => {}}
      />,
    );
    const lines = screen.getAllByTestId("device-keyed-by");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveTextContent(`Keyed on the till by Karim Saleh · ${fmtStamp(keyedAt)}`);
    // Under the keyed device's name, not the other's.
    const [keyedRow, plainRow] = screen.getAllByRole("row").slice(1);
    expect(within(keyedRow).getByText("Front till")).toBeInTheDocument();
    expect(within(keyedRow).getByTestId("device-keyed-by")).toBeInTheDocument();
    expect(within(plainRow).getByText("Back till")).toBeInTheDocument();
    expect(within(plainRow).queryByTestId("device-keyed-by")).not.toBeInTheDocument();
  });

  it("shows no keyed line for a till an activation code keyed (or an older server)", () => {
    render(<DevicesTable devices={[device({ id: "a" }), device({ id: "b", credential_keyed_by_name: null, credential_keyed_at: "2026-12-10T08:30:00Z" })]} onEdit={() => {}} />);
    expect(screen.queryByTestId("device-keyed-by")).not.toBeInTheDocument();
    expect(screen.queryByText(/Keyed on the till|فعّله على الجهاز/)).not.toBeInTheDocument();
  });
});
