/**
 * The feature probe is cached only when it SUCCEEDED. A probe that failed during a deploy (404, 405, a network
 * error) is asked again on the next mount, so the old group editor does not stay for the whole session. The
 * generated hook is real here; only the HTTP layer (`customInstance`) is replaced.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.fn();
vi.mock("@/data/api/custom-instance", () => ({ customInstance: (config: unknown) => http(config) }));

const { useChoicesApiAvailable } = await import("./use-choices-api");

const calls = () => http.mock.calls.filter((c) => (c[0] as { url: string }).url === "/choice-templates").length;
const notFound = () => Object.assign(new Error("Request failed with status code 404"), { response: { status: 404 } });
const networkError = () => Object.assign(new Error("Network Error"), { code: "ERR_NETWORK" });

// No `staleTime` / `gcTime` here: the hook's own options must be the ones that decide.
const clientWith = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const mount = (client: QueryClient) =>
  renderHook(() => useChoicesApiAvailable(), {
    wrapper: ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children),
  });

beforeEach(() => http.mockReset());

describe("useChoicesApiAvailable: only a success is kept", () => {
  it.each([
    ["404", notFound],
    ["a network error", networkError],
  ])("a failed probe (%s) is asked again on the next mount, and the new editor shows", async (_name, fail) => {
    const client = clientWith();
    http.mockRejectedValueOnce(fail()).mockResolvedValue([]);

    const first = mount(client);
    await waitFor(() => expect(calls()).toBe(1));
    await waitFor(() => expect(client.getQueryState(["/choice-templates"])?.status).toBe("error"));
    expect(first.result.current).toBe(false);
    first.unmount();

    const second = mount(client);
    await waitFor(() => expect(second.result.current).toBe(true));
    expect(calls()).toBe(2);
  });

  it("a successful probe stays cached: a remount does not ask again", async () => {
    const client = clientWith();
    http.mockResolvedValue([]);

    const first = mount(client);
    await waitFor(() => expect(first.result.current).toBe(true));
    first.unmount();

    const second = mount(client);
    expect(second.result.current).toBe(true);
    expect(calls()).toBe(1);
  });

  it("an older backend (404 every time) falls back on every mount", async () => {
    const client = clientWith();
    http.mockRejectedValue(notFound());

    for (let n = 1; n <= 2; n++) {
      const m = mount(client);
      await waitFor(() => expect(calls()).toBe(n));
      await waitFor(() => expect(client.getQueryState(["/choice-templates"])?.status).toBe("error"));
      expect(m.result.current).toBe(false);
      m.unmount();
    }
  });
});
