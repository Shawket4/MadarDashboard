import { describe, expect, it } from "vitest";
import { pageFacts, frontMatter, contactLine, tidyMarkdown, absoluteLinks, mainOf, whenToUse, forDevelopers, llmsTxt, llmsFull, type PageText } from "@/lib/agent";
import { REWARDS_PRICES } from "@/lib/rewards";
import { freeLeaks } from "@/lib/free-markers";

const SITE = "https://get.madar-pos.cloud";
const html = `<!doctype html><html lang="ar" dir="rtl"><head><title>أسعار &amp; باقات</title>
<meta name="description" content="لكل فرع &quot;من غير&quot; رسوم"><link rel="canonical" href="${SITE}/ar/pricing/">
<link rel="alternate" hreflang="en" href="${SITE}/en/pricing/"><link rel="alternate" hreflang="ar" href="${SITE}/ar/pricing/"><link rel="alternate" hreflang="x-default" href="${SITE}/en/pricing/">
</head><body><header><a href="/ar/">home</a></header><main id="main"><h1>الأسعار</h1><a href="/ar/faq/">أسئلة</a></main>
<footer><a href="https://wa.me/201211116899?text=hi">wa</a><a class="x" href="tel:+201211116899">+20 121 111 6899</a><a href="mailto:a@b.c">a@b.c</a></footer></body></html>`;

describe("what an agent reads of a page", () => {
  it("takes the page's facts from its head and its contact links", () => {
    expect(pageFacts(html)).toEqual({
      lang: "ar",
      title: "أسعار & باقات",
      description: 'لكل فرع "من غير" رسوم',
      canonical: `${SITE}/ar/pricing/`,
      alternates: [{ lang: "en", href: `${SITE}/en/pricing/` }, { lang: "ar", href: `${SITE}/ar/pricing/` }, { lang: "x-default", href: `${SITE}/en/pricing/` }],
      whatsapp: "https://wa.me/201211116899?text=hi",
      tel: "tel:+201211116899",
      phone: "+20 121 111 6899",
      email: "a@b.c",
    });
  });
  it("takes the page's <main>, its links made absolute", () => {
    expect(mainOf(html)).toBe(`<h1>الأسعار</h1><a href="/ar/faq/">أسئلة</a>`);
    expect(absoluteLinks(`<a href="/ar/faq/">x</a><a href="//cdn/x">y</a><a href="#a">z</a>`, SITE)).toBe(`<a href="${SITE}/ar/faq/">x</a><a href="//cdn/x">y</a><a href="#a">z</a>`);
  });
  it("writes front matter a YAML reader can read, quotes escaped", () => {
    expect(frontMatter({ title: 'Say "hi"', description: "a\\b", url: `${SITE}/en/`, language: "en", translation: `${SITE}/ar/` })).toBe(
      `---\ntitle: "Say \\"hi\\""\ndescription: "a\\\\b"\nurl: ${SITE}/en/\nlanguage: en\ntranslation: ${SITE}/ar/\n---`,
    );
    expect(frontMatter({ title: "T", description: "D", url: "u", language: "en, ar" })).not.toContain("translation");
  });
  it("closes every Markdown page with how to reach Madar, in the page's language", () => {
    const line = contactLine(pageFacts(html), "ar", SITE);
    expect(line).toBe(`**مدار** · القاهرة، مصر · [واتساب](https://wa.me/201211116899?text=hi) · [+20 121 111 6899](tel:+201211116899) · [a@b.c](mailto:a@b.c) · [صفحة التواصل](${SITE}/ar/contact/)`);
    expect(contactLine({ ...pageFacts(html), whatsapp: "", tel: "", phone: "", email: "" }, "en", SITE)).toBe(`**Madar POS** · Cairo, Egypt · [Contact page](${SITE}/en/contact/)`);
  });
  it("tidies converted Markdown", () => {
    expect(tidyMarkdown("-   item\n\n\n\n1.  one  \ntext   ")).toBe("- item\n\n1. one\ntext");
  });
});

describe("llms.txt", () => {
  const facts = pageFacts(html);
  const page = (key: string, lang: "en" | "ar"): PageText => ({ key, lang, title: `${key} title`, description: `${key} description`, canonical: `${SITE}/${lang}/${key}/`, body: `# ${key} body` });
  const input = { site: SITE, free: true, home: { ...facts, description: "Madar POS is the café point of sale." }, pages: { en: [page("pricing", "en"), page("faq", "en")], ar: [page("pricing", "ar")] } };
  it("says what Madar is, when to use it and how to act, then lists every page's Markdown by language", () => {
    const txt = llmsTxt(input);
    expect(txt.startsWith("# Madar POS\n\n> Madar POS is the café point of sale.\n")).toBe(true);
    for (const heading of ["## When to use Madar POS", "## For developers", "## English", "## العربية", "## Legal", "## Optional"]) expect(txt).toContain(heading);
    expect(txt).toContain(`- [pricing title](${SITE}/en/pricing/index.md): pricing description`);
    expect(txt).toContain(`- [pricing title](${SITE}/ar/pricing/index.md): pricing description`);
    expect(txt).toContain("https://api.madar-pos.cloud/mcp");
    expect(txt).toContain("/.well-known/mcp.json");
    expect(txt).toContain(`[Full text](${SITE}/llms-full.txt)`);
  });
  it("states the Rewards prices from the price list, and Free's limits", () => {
    const when = whenToUse(input.home, SITE, true).join("\n");
    expect(when).toContain(`${REWARDS_PRICES.three} EGP for 3 months, ${REWARDS_PRICES.six} for 6 months, ${REWARDS_PRICES.year} for a year`);
    expect(when).toContain("one branch, one till");
    expect(when).toContain(`[WhatsApp](${facts.whatsapp})`);
    expect(forDevelopers(SITE).join("\n")).toContain(`${SITE}/en/developers/`);
  });
  it("with Free hidden, says nothing of the Free plan or the free sign-up", () => {
    const hidden = llmsTxt({ ...input, free: false });
    expect(freeLeaks(hidden)).toEqual([]);
    expect(hidden).toContain("Rewards by Madar");
    expect(hidden).not.toContain("Foodics");
    expect(freeLeaks(llmsFull({ ...input, free: false }))).toEqual([]);
    expect(freeLeaks(llmsTxt(input))).not.toEqual([]);
  });
  it("carries every page in full, English then Arabic", () => {
    const full = llmsFull(input);
    expect(full.indexOf("# pricing body")).toBeGreaterThan(0);
    expect(full.indexOf(`Source: ${SITE}/en/faq/ (English)`)).toBeLessThan(full.indexOf(`Source: ${SITE}/ar/pricing/ (العربية)`));
  });
});
