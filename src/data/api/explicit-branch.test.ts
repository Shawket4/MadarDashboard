// The metrics query and Basira's chat say their branch outright in the body
// (sweep FDASH-F1): the selected branch id, or the nil id for "All branches".
// The X-Branch-Id header still rides along for tabs the server treats as before.
import { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiContext, branchInBody, explicitBranchId, NIL_BRANCH_ID } from "./client";
import { authHeaders } from "./stream-auth";

const post = (url: string, data: unknown) =>
  branchInBody({ headers: new AxiosHeaders(), url, method: "post", data } as InternalAxiosRequestConfig);

afterEach(() => {
  apiContext.setBranch(null);
  vi.unstubAllGlobals();
});

describe("branchInBody", () => {
  it("names the selected branch in the metrics body", () => {
    apiContext.setBranch("branch-maadi");
    expect(post("/metrics/query", { widgets: [] }).data).toEqual({ widgets: [], branch_id: "branch-maadi" });
  });

  it("All branches sends the nil id", () => {
    apiContext.setBranch(null);
    expect(post("/metrics/query", { widgets: [] }).data.branch_id).toBe(NIL_BRANCH_ID);
    expect(NIL_BRANCH_ID).toBe("00000000-0000-0000-0000-000000000000");
  });

  it("covers the chat and its stream, and keeps a branch the caller already named", () => {
    apiContext.setBranch("b1");
    expect(post("/ai/chat", { question: "q" }).data.branch_id).toBe("b1");
    expect(post("/ai/chat/stream", { question: "q" }).data.branch_id).toBe("b1");
    expect(post("/metrics/query", { widgets: [], branch_id: "other" }).data.branch_id).toBe("other");
  });

  it("leaves every other request alone", () => {
    apiContext.setBranch("b1");
    expect(post("/orders", { a: 1 }).data).toEqual({ a: 1 });
    expect(
      branchInBody({ headers: new AxiosHeaders(), url: "/metrics/query", method: "get" } as InternalAxiosRequestConfig).data,
    ).toBeUndefined();
  });
});

describe("the streamed chat", () => {
  it("sends branch_id in its body and the header too", async () => {
    const { askStreaming } = await import("@/features/basira/api");
    apiContext.setBranch("branch-maadi");
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 400, body: null, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    await askStreaming({ question: "q", onFrame: () => {} }).catch(() => {});
    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect(JSON.parse(init.body as string).branch_id).toBe("branch-maadi");
    expect((init.headers as Record<string, string>)["X-Branch-Id"]).toBe("branch-maadi");
    expect(authHeaders()["X-Branch-Id"]).toBe("branch-maadi");
    expect(explicitBranchId()).toBe("branch-maadi");
  });
});
