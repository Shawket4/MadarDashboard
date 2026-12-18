/**
 * Adding people (DSH-7): one typed in, or a spreadsheet — previewed with
 * each row's problem, created only when asked, and reported row by row (a
 * number already in use comes back 409 and says so).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
// Radix Select asks for pointer capture and scrolls its options; jsdom has neither.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

const createEmployee = vi.fn(async (_b: unknown) => ({}));
vi.mock("@/hooks/use-org-id", () => ({ useOrgId: () => "org-1" }));
vi.mock("@/features/staff/util", async () => {
  const real = await vi.importActual<typeof import("@/features/staff/util")>("@/features/staff/util");
  return { ...real, invalidateStaff: vi.fn() };
});
let caps: string[] = ["hr.payroll.edit"];
/** Held at every branch; unset = the same as `caps`. */
let everywhere: string[] | undefined;
vi.mock("@/data/authz/use-authz", () => ({
  useAuthz: () => ({ can: (c: string) => caps.includes(c), canEverywhere: (c: string) => (everywhere ?? caps).includes(c) }),
}));
let settings: Record<string, unknown> = { working_days_per_month: 26, limit_day_hours: 8, period_start_day: 1 };
vi.mock("@/data/api/generated/api", () => ({
  useListBranches: () => ({ data: [{ id: "b1", name: "Zamalek" }, { id: "b2", name: "Maadi" }] }),
  useLinkableUsers: () => ({ data: [{ user_id: "u9", name: "Karim", role: "teller", phone: "201009998887" }] }),
  createEmployee: (b: unknown) => createEmployee(b),
  useGetAttendanceSettings: () => ({ data: settings, isLoading: false }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { AddEmployeeDialog, ImportPeopleDialog } = await import("./add-employees");

const wrap = (node: ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);
const conflict = (msg: string) =>
  new AxiosError("409", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 409, statusText: "Conflict", headers: {}, config: { headers: new AxiosHeaders() }, data: { error: msg },
  });

beforeEach(() => {
  createEmployee.mockReset().mockResolvedValue({});
  caps = ["hr.payroll.edit"];
  everywhere = undefined;
  settings = { working_days_per_month: 26, limit_day_hours: 8, period_start_day: 1 };
});

describe("Add employee", () => {
  it("a staff-app person: name, canonical WhatsApp number, branches and salary in piastres", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    wrap(<AddEmployeeDialog onOpenChange={close} />);
    const add = screen.getByRole("button", { name: "Add employee" });
    await user.type(screen.getByLabelText("Name"), "Sara Ahmed");
    await user.type(screen.getByLabelText("WhatsApp number"), "0100 123 4567");
    await waitFor(() => expect(add).toBeDisabled()); // no branch yet
    await user.click(screen.getByRole("checkbox", { name: "Maadi" }));
    await user.type(screen.getByLabelText("Monthly salary (EGP)"), "9000.5");
    await waitFor(() => expect(add).toBeEnabled());
    await user.click(add);
    await waitFor(() =>
      expect(createEmployee).toHaveBeenCalledWith({
        name: "Sara Ahmed", phone: "201001234567", app_access: true, branch_ids: ["b2"],
        base_salary_piastres: 900_050, job_title: null, hire_date: null, gender: null,
        // One key per new person across retries (sweep T4).
        client_ref: expect.stringMatching(/^[0-9a-f-]{36}$/),
      }),
    );
    expect(close).toHaveBeenCalledWith(false);
  });

  it("won't send a number that isn't one", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={vi.fn()} />);
    await user.type(screen.getByLabelText("Name"), "Omar");
    await user.type(screen.getByLabelText("WhatsApp number"), "12");
    expect(await screen.findByText(/isn't a phone number/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add employee" })).toBeDisabled();
  });

  it("a records-only person needs no number and gets no app access", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={vi.fn()} />);
    await user.click(screen.getByRole("radio", { name: "Records only" }));
    await user.type(screen.getByLabelText("Name"), "Hassan");
    await user.click(screen.getByRole("checkbox", { name: "Zamalek" }));
    await user.click(screen.getByRole("checkbox", { name: "Maadi" }));
    await user.type(screen.getByLabelText("Hire date"), "2026-09-01");
    const add = screen.getByRole("button", { name: "Add employee" });
    await waitFor(() => expect(add).toBeEnabled());
    await user.click(add);
    await waitFor(() =>
      expect(createEmployee).toHaveBeenCalledWith({
        name: "Hassan", phone: null, app_access: false, branch_ids: ["b1", "b2"],
        job_title: null, hire_date: "2026-09-01", gender: null,
        client_ref: expect.stringMatching(/^[0-9a-f-]{36}$/),
      }),
    );
  });

  it("a job title too long says why Add does nothing (H3 silent Save)", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={vi.fn()} />);
    await user.click(screen.getByRole("radio", { name: "Records only" }));
    await user.type(screen.getByLabelText("Name"), "Hassan");
    await user.click(screen.getByRole("checkbox", { name: "Zamalek" }));
    await user.click(screen.getByLabelText("Job title"));
    await user.paste("j".repeat(121));
    await user.click(screen.getByRole("button", { name: "Add employee" }));
    expect(await screen.findByText("At most 120 characters")).toBeInTheDocument();
    expect(createEmployee).not.toHaveBeenCalled();
  });

  it("a staff-app person without a number is refused", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={vi.fn()} />);
    await user.type(screen.getByLabelText("Name"), "Omar");
    await user.click(screen.getByRole("checkbox", { name: "Zamalek" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Add employee" })).toBeDisabled());
  });

  it("no salary field without hr.payroll.edit, and none sent", async () => {
    caps = [];
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={vi.fn()} />);
    expect(screen.queryByLabelText("Monthly salary (EGP)")).toBeNull();
    await user.type(screen.getByLabelText("Name"), "Sara");
    await user.type(screen.getByLabelText("WhatsApp number"), "01001234567");
    await user.click(screen.getByRole("checkbox", { name: "Zamalek" }));
    await user.click(screen.getByRole("button", { name: "Add employee" }));
    await waitFor(() => expect(createEmployee).toHaveBeenCalled());
    expect(createEmployee.mock.calls[0][0]).not.toHaveProperty("base_salary_piastres");
  });

  it("makes an existing user an employee (linked): sends user_id, not a name", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog userId="u9" onOpenChange={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Make employee" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Name")).toBeNull();
    // Their account's number is the default.
    await waitFor(() => expect(screen.getByLabelText("WhatsApp number")).toHaveValue("201009998887"));
    await user.click(screen.getByRole("checkbox", { name: "May sign in to the staff app" }));
    await user.click(screen.getByRole("checkbox", { name: "Maadi" }));
    const make = screen.getByRole("button", { name: "Make employee" });
    await waitFor(() => expect(make).toBeEnabled());
    await user.click(make);
    await waitFor(() =>
      expect(createEmployee).toHaveBeenCalledWith({
        user_id: "u9", phone: "201009998887", app_access: true, branch_ids: ["b2"],
        job_title: null, hire_date: null, gender: null,
        client_ref: expect.stringMatching(/^[0-9a-f-]{36}$/),
      }),
    );
  });
});

describe("Import from a spreadsheet", () => {
  it("previews every row with its problem, creates the good ones, and reports each", async () => {
    const user = userEvent.setup();
    createEmployee.mockImplementation(async (b: unknown) => {
      if ((b as { phone: string }).phone === "201012345678") throw conflict("Someone here already has the number +201012345678.");
      return {};
    });
    wrap(<ImportPeopleDialog onOpenChange={vi.fn()} />);
    const csv = "Name,WhatsApp,Branch,Salary\nSara Ahmed,0100 123 4567,Zamalek,\"9,000\"\nOmar,01012345678,Maadi,\nNo Phone,,Zamalek,\nMona,01112345678,Heliopolis,\n";
    await user.upload(screen.getByLabelText("Spreadsheet"), new File([csv], "people.csv", { type: "text/csv" }));

    expect(await screen.findByText("Sara Ahmed")).toBeInTheDocument();
    expect(within(screen.getByTestId("import-row-4")).getByText(/isn't a phone number/)).toBeInTheDocument();
    expect(within(screen.getByTestId("import-row-5")).getByText(/No branch called "Heliopolis"/)).toBeInTheDocument();
    expect(createEmployee).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Add 2" }));
    await waitFor(() => expect(createEmployee).toHaveBeenCalledTimes(2));
    expect(createEmployee).toHaveBeenCalledWith({ name: "Sara Ahmed", phone: "201001234567", app_access: true, branch_ids: ["b1"], base_salary_piastres: 900_000, client_ref: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect(await within(screen.getByTestId("import-row-2")).findByText("Added")).toBeInTheDocument();
    expect(within(screen.getByTestId("import-row-3")).getByText(/already has the number/)).toBeInTheDocument();
    expect(within(screen.getByTestId("import-row-4")).getByText("Skipped")).toBeInTheDocument();

    // Running again retries only the one that failed.
    createEmployee.mockReset().mockResolvedValue({});
    await user.click(screen.getByRole("button", { name: "Add 1" }));
    await waitFor(() => expect(createEmployee).toHaveBeenCalledTimes(1));
    expect(createEmployee).toHaveBeenCalledWith(expect.objectContaining({ name: "Omar" }));
  });

  it("without hr.payroll.edit: says the salaries won't be saved, shows none and sends none (DSH-7)", async () => {
    caps = [];
    const user = userEvent.setup();
    wrap(<ImportPeopleDialog onOpenChange={vi.fn()} />);
    const csv = "Name,WhatsApp,Branch,Salary\nSara Ahmed,0100 123 4567,Zamalek,9000\n";
    await user.upload(screen.getByLabelText("Spreadsheet"), new File([csv], "people.csv", { type: "text/csv" }));
    expect(await screen.findByRole("status")).toHaveTextContent(/salaries in this sheet won't be saved/);
    expect(within(screen.getByTestId("import-row-2")).queryByText(/9,000/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Add 1" }));
    await waitFor(() => expect(createEmployee).toHaveBeenCalledTimes(1));
    expect(createEmployee.mock.calls[0][0]).not.toHaveProperty("base_salary_piastres");
  });

  it("with it, no notice", async () => {
    const user = userEvent.setup();
    wrap(<ImportPeopleDialog onOpenChange={vi.fn()} />);
    const csv = "Name,WhatsApp,Branch,Salary\nSara Ahmed,0100 123 4567,Zamalek,9000\n";
    await user.upload(screen.getByLabelText("Spreadsheet"), new File([csv], "people.csv", { type: "text/csv" }));
    await screen.findByText("Sara Ahmed");
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("D9: the salary calculator (owner decision 9)", () => {
  it("T4: a salary typed in Arabic digits is read, not dropped (٩٬٠٠٠٫٥٠)", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    await user.type(screen.getByLabelText("Name"), "Sara Ahmed");
    await user.type(screen.getByLabelText("WhatsApp number"), "01001234567");
    await user.click(screen.getByRole("checkbox", { name: "Maadi" }));
    await user.type(screen.getByLabelText("Monthly salary (EGP)"), "٩٬٠٠٠٫٥٠");
    expect(screen.getByLabelText("Monthly salary (EGP)")).toHaveValue("٩٬٠٠٠٫٥٠");
    expect(screen.getByLabelText("Daily rate (EGP)")).toHaveValue("346.17");
    await user.click(screen.getByRole("button", { name: "Add employee" }));
    await waitFor(() => expect(createEmployee).toHaveBeenCalledWith(expect.objectContaining({ base_salary_piastres: 900_050 })));
  });

  it("a day rate fills the monthly salary and the hourly rate, from 26 days of 8 hours", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    await user.type(screen.getByLabelText("Daily rate (EGP)"), "250");
    expect(screen.getByLabelText("Monthly salary (EGP)")).toHaveValue("6500");
    expect(screen.getByLabelText("Hourly rate (EGP)")).toHaveValue("31.25");
    expect(screen.getByText(/26 working days of 8 h/)).toBeInTheDocument();
  });

  it("an hourly rate fills the other two; typing the monthly again takes over", async () => {
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    await user.type(screen.getByLabelText("Hourly rate (EGP)"), "31.25");
    expect(screen.getByLabelText("Monthly salary (EGP)")).toHaveValue("6500");
    expect(screen.getByLabelText("Daily rate (EGP)")).toHaveValue("250");
    const monthly = screen.getByLabelText("Monthly salary (EGP)");
    await user.clear(monthly);
    await user.type(monthly, "7800");
    expect(screen.getByLabelText("Daily rate (EGP)")).toHaveValue("300");
    expect(screen.getByLabelText("Hourly rate (EGP)")).toHaveValue("37.5");
  });

  it("names the first pay, pro rata from the hire date to the period's end (310,000 × 16/31)", async () => {
    const { fmtDate } = await import("@/lib/format");
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    await user.type(screen.getByLabelText("Monthly salary (EGP)"), "3100");
    await user.type(screen.getByLabelText("Hire date"), "2026-10-16");
    expect(screen.getByText(`First pay (from ${fmtDate("2026-10-16")} to ${fmtDate("2026-10-31")}): EGP 1,600.00`)).toBeInTheDocument();
  });

  it("follows the rules' working days and day length", async () => {
    settings = { working_days_per_month: 30, limit_day_hours: 9, period_start_day: 26 };
    const user = userEvent.setup();
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    await user.type(screen.getByLabelText("Monthly salary (EGP)"), "9000");
    expect(screen.getByLabelText("Daily rate (EGP)")).toHaveValue("300");
    expect(screen.getByLabelText("Hourly rate (EGP)")).toHaveValue("33.33");
  });

  it("a manager with the pay right at one branch only gets no salary field (the server would drop it)", () => {
    everywhere = [];
    wrap(<AddEmployeeDialog onOpenChange={() => {}} />);
    expect(screen.queryByLabelText("Monthly salary (EGP)")).toBeNull();
    expect(screen.queryByLabelText("Daily rate (EGP)")).toBeNull();
  });
});

