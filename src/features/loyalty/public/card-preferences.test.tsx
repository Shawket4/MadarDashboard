/**
 * "Stop messages from this shop" flips at once (a switch that waits reads as
 * broken), so a save that fails has to flip it back and say so: a customer who
 * leaves believing they opted out keeps getting messages (sweep WEB-7).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";

const mutate = vi.fn();
vi.mock("@/data/api/generated/api", () => ({
  useSetLoyaltyCardPreferences: () => ({ mutate }),
}));

const i18n = (await import("@/i18n")).default;
await i18n.changeLanguage("en");
const { CardPreferences } = await import("./card-preferences");

type Opts = { onError?: (e: unknown) => void; onSuccess?: () => void };
const failed = new AxiosError("Bad Gateway", "ERR_BAD_RESPONSE", undefined, undefined, {
  status: 502,
  statusText: "Bad Gateway",
  headers: {},
  config: { headers: new AxiosHeaders() },
  data: { error: "Bad gateway" },
});

beforeEach(() => {
  mutate.mockReset();
});

describe("CardPreferences", () => {
  it("a failed opt-out flips the switch back and says it did not save", async () => {
    mutate.mockImplementation((vars: { data: Record<string, unknown> }, opts?: Opts) => {
      if ("marketing_opt_out" in vars.data) opts?.onError?.(failed);
    });
    render(<CardPreferences token="tok" optedOut={false} />);
    const sw = screen.getByRole("switch", { name: "Stop messages from this shop" });
    await userEvent.click(sw);
    expect(mutate).toHaveBeenCalledWith({ token: "tok", data: { marketing_opt_out: true } }, expect.anything());
    expect(sw).not.toBeChecked();
    expect(toast.error).toHaveBeenCalled();
  });

  it("a saved opt-out stays on", async () => {
    mutate.mockImplementation((_v: unknown, opts?: Opts) => opts?.onSuccess?.());
    render(<CardPreferences token="tok" optedOut={false} />);
    const sw = screen.getByRole("switch", { name: "Stop messages from this shop" });
    await userEvent.click(sw);
    expect(sw).toBeChecked();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
