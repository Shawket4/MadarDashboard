import { describe, expect, it } from "vitest";

import { pickFactory } from "./queries";

const loc = (id: string, kind = "factory") => ({ branch_id: id, name: id, kind, open_orders: 0 }) as never;

describe("pickFactory", () => {
  it("the scope's branch when it is a factory, else the first factory", () => {
    const locs = [loc("f1"), loc("f2")];
    expect(pickFactory(locs, "f2")?.branch_id).toBe("f2");
    expect(pickFactory(locs, "shop")?.branch_id).toBe("f1");
    expect(pickFactory(locs, null)?.branch_id).toBe("f1");
  });
  it("none when the business has no factory", () => {
    expect(pickFactory([], null)).toBeNull();
    expect(pickFactory([loc("w", "warehouse")], null)).toBeNull();
    expect(pickFactory(undefined, null)).toBeNull();
  });
});
