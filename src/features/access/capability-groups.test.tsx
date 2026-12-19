import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CapabilityGroups } = await import("./capability-groups");

const renderGroups = (filter?: Parameters<typeof CapabilityGroups>[0]["filter"]) =>
  render(<CapabilityGroups filter={filter} control={(m) => <span data-testid={`ctl-${m.key}`}>{m.key}</span>} />);

const box = () => screen.getByPlaceholderText("Search permissions");

describe("CapabilityGroups search", () => {
  it("shows the search box and no count when idle; Advanced stays closed", () => {
    renderGroups();
    expect(box()).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("See business settings")).not.toBeInTheDocument();
  });

  it("filters rows by label and shows a count", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "refund money");
    expect(screen.getByText("Refund money")).toBeInTheDocument();
    expect(screen.queryByText("Edit customers")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/^\d+ permissions?$/);
  });

  it("matches by key and keeps the row's control", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "customers.edit");
    expect(screen.getByText("Edit customers")).toBeInTheDocument();
    expect(screen.getByTestId("ctl-customers.edit")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 permission");
  });

  it("keeps group headings for the matches", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "customers.edit");
    expect(screen.getByRole("heading", { name: "Customers and loyalty" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Delivery" })).not.toBeInTheDocument();
  });

  it("opens Advanced for an advanced match, and collapses again on clear", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "org.settings.read");
    expect(screen.getByText("See business settings")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Clear search" }));
    expect(box()).toHaveValue("");
    expect(screen.queryByText("See business settings")).not.toBeInTheDocument();
    expect(screen.getByText("Edit customers")).toBeInTheDocument();
  });

  it("clears on Escape", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "refund");
    await u.keyboard("{Escape}");
    expect(box()).toHaveValue("");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("matches Arabic with folding (hamza and ta marbuta)", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "استرداد");
    expect(screen.getByText("Refund money")).toBeInTheDocument();
  });

  it("shows an empty state with the query", async () => {
    const u = userEvent.setup();
    renderGroups();
    await u.type(box(), "zzzqqq");
    expect(screen.getByText("No permission matches “zzzqqq”")).toBeInTheDocument();
    expect(screen.queryByText("Refund money")).not.toBeInTheDocument();
  });

  it("still applies the caller's filter while searching", async () => {
    const u = userEvent.setup();
    renderGroups((m) => m.key !== "customers.edit");
    await u.type(box(), "customers.edit");
    expect(screen.queryByText("Edit customers")).not.toBeInTheDocument();
    expect(within(screen.getByRole("status")).queryByText(/permission/)).toBeInTheDocument();
  });
});
