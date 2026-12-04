import { describe, expect, it } from "vitest";

import { customersListParams } from "./queries";

describe("customersListParams", () => {
  it("trims the search, drops empties, and asks for one page plus the row that says more follow", () => {
    expect(customersListParams({ q: "  sara ", member: undefined, from: null }, 1, 50)).toEqual({
      q: "sara", member: undefined, source: undefined, limit: 51, offset: 0,
    });
    expect(customersListParams({ q: "", member: true, from: "online" }, 3, 100)).toMatchObject({
      q: undefined, member: true, source: "online", limit: 101, offset: 200,
    });
  });
});
