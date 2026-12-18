// Sweep AUTH-U4: the customer's phone proof is sent in a header, never in a URL
// (a URL lands in every proxy's access log).
import { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { describe, expect, it } from "vitest";

import { phoneTokenInHeader } from "./client";

const req = (over: Partial<InternalAxiosRequestConfig>) =>
  phoneTokenInHeader({ headers: new AxiosHeaders(), ...over } as InternalAxiosRequestConfig);

describe("phoneTokenInHeader", () => {
  it("moves the token of a read from the query to the header", () => {
    const c = req({
      url: "/public/delivery-orders/history",
      method: "GET",
      params: { phone: "201000000001", org_id: "o", device_token: "tok" },
    });
    expect(c.params).toEqual({ phone: "201000000001", org_id: "o" });
    expect(c.headers.get("X-Phone-Token")).toBe("tok");
  });

  it("drops an empty or missing token from the URL and sends no header", () => {
    for (const device_token of ["", null, undefined]) {
      const c = req({ url: "/public/order-now/M1", method: "get", params: { device_token } });
      expect(c.params).toEqual({});
      expect(c.headers.has("X-Phone-Token")).toBe(false);
    }
  });

  it("leaves writes and reads without a token alone", () => {
    const body = { device_token: "tok" };
    const post = req({ url: "/public/delivery-orders", method: "POST", data: body, params: { device_token: "x" } });
    expect(post.params).toEqual({ device_token: "x" });
    expect(post.headers.has("X-Phone-Token")).toBe(false);
    expect(req({ url: "/branches", method: "GET", params: { org_id: "o" } }).params).toEqual({ org_id: "o" });
    expect(req({ url: "/branches", method: "GET" }).params).toBeUndefined();
  });
});
