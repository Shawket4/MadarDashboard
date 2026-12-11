/**
 * Taking a booking by phone: the guest's name and number are validated by the
 * form (RHF + Zod, the shared phone rule), in the reader's language, and the
 * number goes out in canonical form.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BookingView } from "@/data/api/generated/models/bookingView";

const SLOT = "2026-09-21T17:00:00Z";
const createBooking = vi.fn();
const updateBooking = vi.fn();
vi.mock("@/data/api/generated/api", () => ({
  createBooking: (...a: unknown[]) => createBooking(...a),
  updateBooking: (...a: unknown[]) => updateBooking(...a),
  useListSections: () => ({ data: [] }),
  useBookingAvailability: () => ({
    data: { slots: [{ starts_at: SLOT, available: true, table_ids: [] }] },
    isLoading: false,
    isFetching: false,
  }),
}));

const i18n = (await import("@/i18n")).default;
const { BookingDialog } = await import("./booking-dialog");
const { bookingGuestSchema, guestValuesOf } = await import("./util");

const renderDialog = (booking: BookingView | null = null) =>
  render(
    <BookingDialog branchId="b1" date="2026-09-21" booking={booking} open onOpenChange={() => {}} settings={undefined} tables={[]} />,
  );

const confirm = () => screen.getByRole("button", { name: /Confirm booking|تأكيد الحجز/ });

beforeEach(async () => {
  createBooking.mockReset().mockResolvedValue({});
  updateBooking.mockReset().mockResolvedValue({});
  await i18n.changeLanguage("en");
});

describe("BookingDialog", () => {
  it("requires a name and a phone, on their fields", async () => {
    renderDialog();
    await userEvent.click(confirm());
    expect(await screen.findByText("Guest name is required")).toHaveAttribute("role", "alert");
    expect(screen.getByText("Enter the guest's phone number")).toHaveAttribute("role", "alert");
    expect(screen.getByLabelText("Guest name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Phone")).toHaveAttribute("aria-invalid", "true");
    expect(createBooking).not.toHaveBeenCalled();
  });

  it.each([
    ["en", "Enter a valid phone number"],
    ["ar", "أدخل رقم هاتف صحيح"],
  ])("refuses a number that is not a phone (%s)", async (lang, message) => {
    await i18n.changeLanguage(lang);
    renderDialog();
    await userEvent.type(screen.getByLabelText(/Guest name|اسم الضيف/), "Sara");
    await userEvent.type(screen.getByLabelText(/^Phone$|الهاتف/), "12345");
    await userEvent.click(confirm());
    expect(await screen.findByText(message)).toHaveAttribute("role", "alert");
    expect(createBooking).not.toHaveBeenCalled();
  });

  it("still asks for a time once the guest is valid", async () => {
    renderDialog();
    await userEvent.type(screen.getByLabelText("Guest name"), "Sara");
    await userEvent.type(screen.getByLabelText("Phone"), "01001234567");
    await userEvent.click(confirm());
    expect(await screen.findByText("Pick a time")).toBeInTheDocument();
    expect(createBooking).not.toHaveBeenCalled();
  });

  it("sends the phone in canonical form, however it was typed", async () => {
    renderDialog();
    await userEvent.type(screen.getByLabelText("Guest name"), "  Sara ");
    await userEvent.type(screen.getByLabelText("Phone"), "0100 123-4567");
    await userEvent.click(screen.getByRole("button", { pressed: false }));
    await userEvent.click(confirm());
    await waitFor(() => expect(createBooking).toHaveBeenCalledTimes(1));
    expect(createBooking.mock.calls[0][0]).toMatchObject({
      branch_id: "b1",
      starts_at: SLOT,
      guest_name: "Sara",
      guest_phone: "201001234567",
      notes: null,
    });
  });
});

describe("the guest schema", () => {
  it("shows a stored canonical phone the way a host types it", () => {
    expect(guestValuesOf({ guest_name: "Sara", guest_phone: "201001234567", notes: null }).guest_phone).toBe("01001234567");
  });
  it("accepts Arabic-Indic digits and international numbers", () => {
    const ok = (guest_phone: string) => bookingGuestSchema.safeParse({ guest_name: "x", guest_phone, notes: "" }).success;
    expect(ok("٠١٠٠١٢٣٤٥٦٧")).toBe(true);
    expect(ok("+966512345678")).toBe(true);
    expect(ok("010")).toBe(false);
  });
});

/**
 * The server refuses any `table_ids` on a SEATED booking ("move them on the
 * floor"). The dialog pre-ticks manual tables for every booking that has them
 * and sent them on every save, so adding a note to a seated party's booking
 * was a 409 (sweep CUST-B3). An edit that leaves a seated booking's tables
 * alone sends none; a booking not yet seated still sends its chosen tables.
 */
describe("BookingDialog — editing a booking with tables", () => {
  const booking = (status: string): BookingView => ({
    id: "bk-1", branch_id: "b1", status, party_size: 4, starts_at: SLOT, ends_at: "2026-09-21T19:00:00Z", held_from: SLOT,
    guest_name: "Sara", guest_phone: "201001234567", notes: null, section_id: null, needs_table: false,
    table_ids: ["t-1"], table_labels: ["T1"], locale: "en", phone_verified: true, source: "host",
    created_at: "2026-09-20T10:00:00Z", updated_at: "2026-09-20T10:00:00Z",
  }) as BookingView;
  const tables = [{ id: "t-1", label: "T1", seats: 4, section_id: null }, { id: "t-2", label: "T2", seats: 4, section_id: null }] as never;
  const edit = (b: BookingView) =>
    render(<BookingDialog branchId="b1" date="2026-09-21" booking={b} open onOpenChange={() => {}} settings={undefined} tables={tables} />);

  it("a note on a seated booking sends no table_ids", async () => {
    edit(booking("seated"));
    await userEvent.type(screen.getByLabelText("Notes"), "Birthday");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateBooking).toHaveBeenCalledTimes(1));
    expect(updateBooking.mock.calls[0][1]).toMatchObject({ notes: "Birthday", table_ids: null });
  });

  /*
   * With no table_ids the server keeps a seated booking's tables only while its
   * window and party stay put; a longer stay or a bigger party makes it pick
   * NEW tables while the party sits at T1 (review of CUST-B3). Those edits keep
   * sending the current tables, so the server's 409 ("move them on the floor")
   * still protects the party.
   */
  it("a longer stay for a seated party still sends its tables", async () => {
    edit(booking("seated"));
    const duration = screen.getByLabelText("Duration (min)");
    await userEvent.clear(duration);
    await userEvent.type(duration, "150");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateBooking).toHaveBeenCalledTimes(1));
    expect(updateBooking.mock.calls[0][1]).toMatchObject({ duration_minutes: 150, table_ids: ["t-1"] });
  });

  it("a bigger party for a seated booking still sends its tables", async () => {
    edit(booking("seated"));
    const party = screen.getByLabelText("Party");
    await userEvent.clear(party);
    await userEvent.type(party, "6");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateBooking).toHaveBeenCalledTimes(1));
    expect(updateBooking.mock.calls[0][1]).toMatchObject({ party_size: 6, table_ids: ["t-1"] });
  });

  it("a booking not yet seated keeps sending the tables the host chose", async () => {
    edit(booking("confirmed"));
    await userEvent.type(screen.getByLabelText("Notes"), "Birthday");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateBooking).toHaveBeenCalledTimes(1));
    expect(updateBooking.mock.calls[0][1]).toMatchObject({ table_ids: ["t-1"] });
  });
});
