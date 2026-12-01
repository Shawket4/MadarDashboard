/**
 * Tap to identify (NFC stands) under `dev:mock`: an in-memory store per
 * branch, so the Programme card (switch, stands, till picker, new address,
 * remove, the printable code) and the loyalty bundle's `/tapped/<code>` page
 * and card button can be driven without a backend. A reload re-seeds it.
 *
 * Like the server, every write answers with the branch's whole settings,
 * switching on for the first time makes the first stand ("Counter", every
 * till), and switching off keeps the stands.
 *
 * Not mocked: `GET /public/loyalty/tap/<code>` (the tag's own address is a
 * navigation that the server answers with a redirect, never a request these
 * pages make) and the till's accept / ignore.
 */
import { http, HttpResponse } from "msw";

import type { Device, TapLinkResult, TapSettings, TapStand, TapStandInfo } from "@/data/api/generated/models";

import { MOCK_BRANCHES, MOCK_ORG_ID, MOCK_QR } from "./data";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const newCode = () => Array.from({ length: 12 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
const tagUrl = (code: string) => `https://loyalty.madar-pos.cloud/api/public/loyalty/tap/${code}`;
const codeOf = (s: TapStand) => s.url.slice(s.url.lastIndexOf("/") + 1);

const branches = new Map<string, TapSettings>();
const settingsOf = (branchId: string): TapSettings => {
  let s = branches.get(branchId);
  if (!s) branches.set(branchId, (s = { branch_id: branchId, enabled: false, stands: [] }));
  return s;
};
const newStand = (branchId: string, name: string, deviceId: string | null): TapStand => ({
  id: `tap_${Math.random().toString(36).slice(2, 10)}`,
  branch_id: branchId,
  name,
  device_id: deviceId,
  url: tagUrl(newCode()),
  created_at: new Date().toISOString(),
});
const findStand = (id: string) => {
  for (const s of branches.values()) {
    const stand = s.stands.find((x) => x.id === id);
    if (stand) return { settings: s, stand };
  }
  return null;
};
const standByCode = (code: string) => {
  for (const s of branches.values()) {
    const stand = s.stands.find((x) => codeOf(x) === code);
    if (stand) return { settings: s, stand };
  }
  return null;
};
const notFound = () => HttpResponse.json({ error: "Not found: Stand not found" }, { status: 404 });

/** A branch's tills, for the stand's till picker (and the Devices page). */
const mockDevices = (branchId: string): Device[] =>
  [
    { code: "T1", label: "Front counter", kind: "pos" as const },
    { code: "T2", label: null, kind: "pos" as const },
    { code: "K1", label: "Kitchen", kind: "kds" as const },
  ].map((d, i) => ({
    id: `dev_${branchId}_${i + 1}`,
    org_id: MOCK_ORG_ID,
    branch_id: branchId,
    code: d.code,
    code_conflict: false,
    kind: d.kind,
    label: d.label,
    first_seen_at: "2026-09-01T08:00:00Z",
    last_seen_at: new Date().toISOString(),
  }));

/** This browser's link, on the public side (the server keeps it in a cookie). */
let linkedName: string | null = null;

export const tapHandlers = [
  http.get("*/devices", ({ request }) =>
    HttpResponse.json(mockDevices(new URL(request.url).searchParams.get("branch_id") ?? MOCK_BRANCHES[0].id)),
  ),

  // ── The dashboard ──────────────────────────────────────────────────────────
  http.get("*/loyalty/taps/settings", ({ request }) =>
    HttpResponse.json(settingsOf(new URL(request.url).searchParams.get("branch_id") ?? "")),
  ),
  http.put("*/loyalty/taps/settings", async ({ request }) => {
    const body = (await request.json()) as { branch_id: string; enabled: boolean };
    const s = settingsOf(body.branch_id);
    s.enabled = body.enabled;
    if (s.enabled && !s.stands.length) s.stands.push(newStand(body.branch_id, "Counter", null));
    return HttpResponse.json(s);
  }),
  http.post("*/loyalty/taps/stands", async ({ request }) => {
    const body = (await request.json()) as { branch_id: string; name: string; device_id?: string | null };
    const s = settingsOf(body.branch_id);
    s.stands.push(newStand(body.branch_id, body.name.trim(), body.device_id ?? null));
    return HttpResponse.json(s);
  }),
  http.get("*/loyalty/taps/stands/:id/qr", ({ params }) => {
    const hit = findStand(String(params.id));
    if (!hit) return notFound();
    // The short link IS the address here, as on the server.
    return HttpResponse.json({
      ...MOCK_QR("loyalty_tap", "", codeOf(hit.stand)),
      short_url: hit.stand.url,
      long_url: hit.stand.url,
    });
  }),
  http.post("*/loyalty/taps/stands/:id/new-url", ({ params }) => {
    const hit = findStand(String(params.id));
    if (!hit) return notFound();
    hit.stand.url = tagUrl(newCode());
    return HttpResponse.json(hit.settings);
  }),
  http.patch("*/loyalty/taps/stands/:id", async ({ params, request }) => {
    const hit = findStand(String(params.id));
    if (!hit) return notFound();
    const body = (await request.json()) as { name?: string | null; device_id?: string | null };
    if (typeof body.name === "string") hit.stand.name = body.name.trim();
    // Present, even as null, changes the till; left out changes nothing.
    if ("device_id" in body) hit.stand.device_id = body.device_id ?? null;
    return HttpResponse.json(hit.settings);
  }),
  http.delete("*/loyalty/taps/stands/:id", ({ params }) => {
    const hit = findStand(String(params.id));
    if (!hit) return notFound();
    hit.settings.stands = hit.settings.stands.filter((s) => s.id !== hit.stand.id);
    return HttpResponse.json(hit.settings);
  }),

  // ── The customer's pages ───────────────────────────────────────────────────
  // Any 12-character code reads as a live stand of the first branch, so the
  // page can be opened directly: /tapped/ABCDEFGHIJKL?r=link
  http.get("*/public/loyalty/tap-stand/:code", ({ params }) => {
    const code = String(params.code);
    const hit = standByCode(code);
    const active = hit ? hit.settings.enabled : /^[A-Z2-7]{12}$/.test(code);
    const info: TapStandInfo = active
      ? {
          active: true,
          branch_id: hit?.settings.branch_id ?? MOCK_BRANCHES[0].id,
          org_id: MOCK_ORG_ID,
          linked: linkedName !== null,
          ...(linkedName ? { name: linkedName } : {}),
        }
      : { active: false, linked: false };
    return HttpResponse.json(info);
  }),
  http.post("*/public/loyalty/tap-link", async ({ request }) => {
    const body = (await request.json()) as { phone: string };
    // A number ending in 0 has no card at this shop: the page offers to join.
    const result: TapLinkResult = body.phone.endsWith("0") ? { linked: false } : { linked: true, name: "Sara Adel" };
    linkedName = result.linked ? (result.name ?? null) : linkedName;
    return HttpResponse.json(result);
  }),
  http.delete("*/public/loyalty/tap-link", () => {
    linkedName = null;
    return new HttpResponse(null, { status: 204 });
  }),
  http.post("*/public/loyalty/card/:token/tap-link", () => {
    linkedName = "Sara Adel";
    return HttpResponse.json({ linked: true, name: linkedName } satisfies TapLinkResult);
  }),
];
