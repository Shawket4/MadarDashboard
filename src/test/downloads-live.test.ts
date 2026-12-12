/**
 * ADMW-U6: downloads.madar-pos.cloud re-renders its cards when manifest.json is newer than the baked page,
 * then re-opens the "older versions" each card had open. A card that now has one release has no <details>,
 * and `querySelector(...)!.open = true` threw: the rest of the refresh (revealing the new copy buttons,
 * the spotlight) never ran. The script lives in downloads/ (its own project, no vitest), so it is run here.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

const release = (tag: string) => ({
  version: tag.slice(1),
  tag,
  date: "2026-12-01",
  files: [{ name: `Madar-${tag}.apk`, size: 1000, sha256: "ab".repeat(32), url: `/pos/${tag}/x.apk`, date: "2026-12-01", tag }],
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  document.body.innerHTML = "";
});

describe("downloads live refresh (ADMW-U6)", () => {
  it("a card whose older versions were open, now with one release, still gets its copy buttons", async () => {
    // The baked page: POS with two releases, its older versions open.
    const { renderProducts } = await import("../../downloads/src/lib/render");
    const baked = { generated: "2026-12-01T00:00:00Z", products: { pos: { releases: [release("v2.0.0"), release("v1.0.0")] } } };
    document.body.innerHTML = `<div id="products" data-lang="en" data-generated="${baked.generated}">${renderProducts(baked, "en")}</div>`;
    document.querySelector<HTMLDetailsElement>("#pos details")!.open = true;
    // The server's newer manifest: the old build was withdrawn, one release left.
    const fresh = { generated: "2026-12-02T00:00:00Z", products: { pos: { releases: [release("v2.1.0")] } } };
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => fresh })));
    const errors: unknown[] = [];
    const onError = (e: PromiseRejectionEvent | ErrorEvent) => errors.push("reason" in e ? e.reason : e.error);
    window.addEventListener("unhandledrejection", onError);

    await import("../../downloads/src/scripts/live");
    await vi.waitFor(() => expect(document.getElementById("products")!.dataset.generated).toBe(fresh.generated));
    await new Promise((r) => setTimeout(r, 0));

    window.removeEventListener("unhandledrejection", onError);
    expect(errors).toEqual([]);
    const copy = [...document.querySelectorAll<HTMLElement>("#products .js-only")];
    expect(copy.length).toBeGreaterThan(0);
    expect(copy.every((b) => !b.hidden)).toBe(true);
  });
});
