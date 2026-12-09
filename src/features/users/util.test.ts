/**
 * The Users page offered Delete on the viewer's own row (the server refuses
 * it, so the toast said "You don't have permission" instead of why) and an
 * edit pencil on owners a branch manager can't touch. `accountReach` is the
 * rule the page now asks, mirroring the server's guards (account changes,
 * 2026-12-09).
 */
import { describe, expect, it } from "vitest";

import { accountReach } from "./util";

const owner = { id: "o1", role: "org_admin" as const };
const owner2 = { id: "o2", role: "org_admin" as const };
const madar = { id: "s1", role: "super_admin" as const };
const manager = { id: "m1", role: "branch_manager" as const };
const manager2 = { id: "m2", role: "branch_manager" as const };
const teller = { id: "t1", role: "teller" as const };
const waiter = { id: "w1", role: "waiter" as const };
const kitchen = { id: "k1", role: "kitchen" as const };

const BOTH = { edit: true, delete: true };
const EDIT_ONLY = { edit: true, delete: false };
const NONE = { edit: false, delete: false };

describe("accountReach", () => {
  it("never offers Delete on your own row, whoever you are", () => {
    for (const me of [madar, owner, manager, teller]) expect(accountReach(me, me)).toEqual(EDIT_ONLY);
  });

  it("lets Madar and an owner manage everyone else, other owners included", () => {
    for (const them of [owner2, manager, teller, waiter, kitchen]) {
      expect(accountReach(madar, them)).toEqual(BOTH);
      expect(accountReach(owner, them)).toEqual(BOTH);
    }
    expect(accountReach(madar, owner)).toEqual(BOTH);
    // Madar's own accounts belong to no shop, so an owner never lists one; the
    // server would refuse it anyway (it holds more than the owner).
    expect(accountReach(owner, madar)).toEqual(NONE);
  });

  it("lets a branch manager manage the till roles only", () => {
    for (const them of [teller, waiter, kitchen]) expect(accountReach(manager, them)).toEqual(BOTH);
    for (const them of [owner, manager2, madar]) expect(accountReach(manager, them)).toEqual(NONE);
  });

  it("gives a till role nobody but themselves", () => {
    for (const them of [owner, manager, waiter, kitchen]) expect(accountReach(teller, them)).toEqual(NONE);
  });

  it("offers nothing before the viewer is known", () => {
    expect(accountReach(null, teller)).toEqual(NONE);
    expect(accountReach(undefined, teller)).toEqual(NONE);
  });
});
