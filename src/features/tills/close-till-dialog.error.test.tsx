/**
 * A close preview that fails (a 5xx, the network) used to leave the dialog on
 * its skeleton for ever, with no message and no way to try again, so the till
 * could not be closed from the dashboard and nobody was told why (sweep WEB-15).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";

import { till } from "./fixtures.test-util";

const refetch = vi.fn();
const failed = new AxiosError("Service Unavailable", "ERR_BAD_RESPONSE", undefined, undefined, {
  status: 503,
  statusText: "Service Unavailable",
  headers: {},
  config: { headers: new AxiosHeaders() },
  data: { error: "The till service is restarting" },
});

vi.mock("./api", async () => ({
  ...(await vi.importActual<typeof import("./api")>("./api")),
  useCloseTillPreview: () => ({ isLoading: false, isError: true, error: failed, data: undefined, refetch, isFetching: false }),
  useCloseTill: () => ({ mutate: vi.fn(), isPending: false }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CloseTillDialog } = await import("./close-till-dialog");

describe("CloseTillDialog when the preview fails", () => {
  it("says why and offers to try again, instead of a skeleton", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CloseTillDialog till={till({ status: "open" })} open onOpenChange={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/The till service is restarting/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Try again|Retry/ }));
    expect(refetch).toHaveBeenCalled();
  });
});
