// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { page, fakeObserver, fakeFrames, place } from "./helpers";
import { initDialogs } from "@/scripts/dialogs";
import { initPricing } from "@/scripts/pricing";
import { initCampaign } from "@/scripts/campaign";
import { initPrefetch } from "@/scripts/prefetch";
import { initSticky } from "@/scripts/sticky";
import { initScroll } from "@/scripts/scroll";
import { initSpy } from "@/scripts/spy";

afterEach(() => vi.unstubAllGlobals());

describe("the head script", () => {
  const boot = readFileSync(path.join(import.meta.dirname, "../../src/scripts/classic/boot.js"), "utf8");
  const run = (reduce: boolean) => {
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-soft");
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce") }));
    new Function(boot)();
    return document.documentElement;
  };
  it("marks a fresh arrival with motion allowed: js, motion, m", () => {
    expect([...run(false).classList].sort()).toEqual(["js", "m", "motion"]);
  });
  it("under reduced motion marks js alone, and hides nothing", () => {
    const root = run(true);
    expect([...root.classList]).toEqual(["js"]);
  });
});

describe("the contact sheet and the phone menu", () => {
  let doc: Document;
  beforeEach(() => {
    doc = page(`
      <a id="talk" href="https://wa.me/1" data-open-contact>Talk</a><button id="burger" data-open-menu>Menu</button>
      <dialog data-contact><p>contact</p></dialog>
      <dialog data-menu><button id="x" data-close-menu>x</button><a id="go" href="#there">Features</a>
        <button id="more" data-menu-more aria-expanded="false" aria-controls="areas">areas</button><div id="areas" inert></div></dialog>`);
    initDialogs(doc, window);
  });
  const contact = () => doc.querySelector<HTMLDialogElement>("[data-contact]")!;
  const menu = () => doc.querySelector<HTMLDialogElement>("[data-menu]")!;
  const click = (id: string) => {
    const e = new MouseEvent("click", { bubbles: true, cancelable: true });
    doc.getElementById(id)!.dispatchEvent(e);
    return e;
  };

  it("Talk to us opens the sheet instead of following its link", () => {
    expect(click("talk").defaultPrevented).toBe(true);
    expect(contact().open).toBe(true);
  });
  it("a click on the backdrop closes it; a click inside does not", () => {
    click("talk");
    contact().querySelector("p")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(contact().open).toBe(true);
    contact().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(contact().open).toBe(false);
  });
  it("the menu opens, and closes by its button, by Escape and by following a link", () => {
    click("burger");
    expect(menu().open).toBe(true);
    click("x");
    expect(menu().open).toBe(false);
    click("burger");
    const cancel = new Event("cancel", { cancelable: true });
    menu().dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(menu().open).toBe(false);
    click("burger");
    click("go");
    expect(menu().open).toBe(false);
  });
  it("opening the sheet from the menu closes the menu first", () => {
    click("burger");
    click("talk");
    expect(menu().open).toBe(false);
    expect(contact().open).toBe(true);
  });
  it("Features opens onto its areas, which are inert while shut", () => {
    const more = doc.getElementById("more")!;
    const areas = doc.getElementById("areas")!;
    click("more");
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(areas.inert).toBe(false);
    click("more");
    expect(more.getAttribute("aria-expanded")).toBe("false");
    expect(areas.inert).toBe(true);
  });
  it("is never open on a page come back to", () => {
    click("burger");
    window.dispatchEvent(new Event("pageshow"));
    expect(menu().open).toBe(false);
  });
});

describe("the price list's pick", () => {
  it("the package under the list, its WhatsApp message and the sticky bar follow the pick", () => {
    const doc = page(`
      <fieldset data-price-list>
        <input type="radio" name="package" value="advanced-six" checked data-name="Advanced · 6 months" data-price="19,000 EGP" data-href="https://wa.me/1?text=a">
        <input type="radio" name="package" value="essential-year" data-name="Essential · 1 year" data-price="30,000 EGP" data-href="https://wa.me/1?text=e">
      </fieldset>
      <p data-pick-name>x</p><p data-pick-price>x</p><a data-pick-cta href="#">ask</a>
      <div data-sticky><a href="#"><span data-sticky-label>WhatsApp</span></a></div>`);
    initPricing(doc);
    expect(doc.querySelector("[data-pick-name]")!.textContent).toBe("Advanced · 6 months");
    const other = doc.querySelector<HTMLInputElement>('input[value="essential-year"]')!;
    other.checked = true;
    other.dispatchEvent(new Event("change", { bubbles: true }));
    expect(doc.querySelector("[data-pick-name]")!.textContent).toBe("Essential · 1 year");
    expect(doc.querySelector("[data-pick-price]")!.textContent).toBe("30,000 EGP");
    expect(doc.querySelector<HTMLAnchorElement>("[data-pick-cta]")!.href).toBe("https://wa.me/1?text=e");
    expect(doc.querySelector<HTMLAnchorElement>("[data-sticky] a")!.href).toBe("https://wa.me/1?text=e");
    expect(doc.querySelector("[data-sticky-label]")!.textContent).toBe("Essential · 1 year");
  });
  it("does nothing on a page with no price list", () => {
    expect(() => initPricing(page("<p>hello</p>"))).not.toThrow();
  });
});

describe("campaign tags", () => {
  const links = `<a id="s" href="https://madar-pos.cloud/signup?lang=en">sign up</a><a id="o" href="https://madar-pos.cloud/">dashboard</a>`;
  const store = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), kept };
  };
  it("go onto the sign-up links and are kept for the visit", () => {
    const s = store();
    const doc = page(links);
    initCampaign(doc, "?utm_source=instagram&page=2", s);
    expect(doc.querySelector<HTMLAnchorElement>("#s")!.href).toBe("https://madar-pos.cloud/signup?lang=en&utm_source=instagram");
    expect(doc.querySelector<HTMLAnchorElement>("#o")!.href).toBe("https://madar-pos.cloud/");
    const next = page(links);
    initCampaign(next, "", s);
    expect(next.querySelector<HTMLAnchorElement>("#s")!.href).toContain("utm_source=instagram");
  });
  it("leave the links alone when there are none, and survive blocked storage", () => {
    const doc = page(links);
    initCampaign(doc, "", store());
    expect(doc.querySelector<HTMLAnchorElement>("#s")!.href).toBe("https://madar-pos.cloud/signup?lang=en");
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(() => initCampaign(page(links), "?utm_source=x", blocked)).not.toThrow();
    expect(document.querySelector<HTMLAnchorElement>("#s")!.href).toContain("utm_source=x");
  });
});

describe("prefetch", () => {
  it("fetches a page ahead once the visitor heads for its link, each page once", () => {
    const doc = page(`<a id="p" href="/en/pricing/"><span id="in">Pricing</span></a><a id="w" href="https://wa.me/1">wa</a><a id="h" href="#day">day</a>`);
    initPrefetch(doc, "https://get.madar-pos.cloud/en/");
    const over = (id: string) => doc.getElementById(id)!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    over("in");
    over("p");
    over("w");
    over("h");
    const hints = [...doc.head.querySelectorAll<HTMLLinkElement>('link[rel="prefetch"]')].map((l) => l.getAttribute("href"));
    expect(hints).toEqual(["https://get.madar-pos.cloud/en/pricing/"]);
  });
});

describe("the phones' sticky bar", () => {
  it("shows after the first screen, and steps aside for the page's own action and the closing band", () => {
    const io = fakeObserver();
    const doc = page(`<main><section id="hero"></section><div id="own" data-hides-sticky></div></main><section id="closing"></section><div data-sticky data-visible="false"></div>`);
    initSticky(doc);
    const bar = doc.querySelector<HTMLElement>("[data-sticky]")!;
    const [hero, own, closing] = ["hero", "own", "closing"].map((id) => doc.getElementById(id)!);
    io.see(hero!, true);
    expect(bar.dataset.visible).toBe("false");
    io.see(hero!, false);
    expect(bar.dataset.visible).toBe("true");
    io.see(own!, true);
    expect(bar.dataset.visible).toBe("false");
    io.see(own!, false);
    expect(bar.dataset.visible).toBe("true");
    io.see(closing!, true);
    expect(bar.dataset.visible).toBe("false");
    io.see(closing!, false, { top: -900, bottom: -100 }); // scrolled past it, into the footer
    expect(bar.dataset.visible).toBe("false");
  });
});

describe("the header and the jump nav", () => {
  it("the header turns solid once the page moves, and its line fills", () => {
    const frames = fakeFrames();
    const doc = page(`<header data-header data-solid="false"></header>`);
    Object.defineProperty(doc.documentElement, "scrollHeight", { value: 3000, configurable: true });
    const win = { scrollY: 0, innerHeight: 1000, addEventListener: vi.fn() } as unknown as Window;
    const paint = initScroll(doc, win);
    const header = doc.querySelector<HTMLElement>("[data-header]")!;
    expect(header.dataset.solid).toBe("false");
    (win as { scrollY: number }).scrollY = 1000;
    paint();
    expect(header.dataset.solid).toBe("true");
    expect(header.style.getPropertyValue("--progress")).toBe("0.5000");
    expect(frames.pending()).toBe(0);
  });
  it("the jump nav marks the area the page is on", () => {
    fakeFrames();
    const doc = page(`<nav data-spy><div class="jump-row"><a data-spy-link="till" href="#till">Till</a><a data-spy-link="stock" href="#stock">Stock</a></div></nav><section id="till"></section><section id="stock"></section>`);
    const nav = doc.querySelector<HTMLElement>("[data-spy]")!;
    place(nav, { bottom: 120 });
    place(doc.getElementById("till")!, { top: -500 });
    place(doc.getElementById("stock")!, { top: 100 });
    doc.querySelector<HTMLElement>(".jump-row")!.scrollTo = vi.fn();
    initSpy(nav, doc, window);
    expect(doc.querySelector('[data-spy-link="stock"]')!.getAttribute("aria-current")).toBe("true");
    expect(doc.querySelector('[data-spy-link="till"]')!.hasAttribute("aria-current")).toBe(false);
  });
});
