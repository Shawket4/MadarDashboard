// Files for agents and AI crawlers, written after the build (astro:build:done):
//  - <page>/index.md beside every language page's index.html: the page's <main> as Markdown,
//    with a front matter block and the contact line. nginx serves it for Accept: text/markdown.
//  - /index.md (the root page) and /free/index.md (the Free page's front door, while there is one).
//  - /404.md: the 404 page as Markdown, with the sitemap and llms.txt.
//  - /llms.txt and /llms-full.txt.
// Everything is read back from the built HTML, so titles and copy have one source. This file
// reads, converts (turndown) and writes; what it writes is assembled by src/lib/agent.ts
// (unit-tested).
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import TurndownService from "turndown";
import { LANGS, PAGE_URLS, isLive } from "../src/lib/pages.ts";
import { SHOW_FREE } from "../src/lib/flags.ts";
import { pageFacts, mainOf, absoluteLinks, tidyMarkdown, frontMatter, contactLine, llmsTxt, llmsFull } from "../src/lib/agent.ts";

function converter(site) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced", emDelimiter: "_" });
  // Rules added later are checked first.
  td.addRule("summary", { filter: "summary", replacement: (content) => `\n\n### ${content.replace(/\s+/g, " ").trim()}\n\n` });
  td.addRule("table", {
    // Tables (the developers page's endpoints, the Rewards prices) as pipe tables.
    filter: "table",
    replacement: (_, node) => {
      // turndown's DOM in Node has no querySelectorAll: walk the element children.
      const kids = (n) => [...n.childNodes].filter((c) => c.nodeType === 1);
      const find = (n, name) => kids(n).flatMap((c) => (c.nodeName === name ? [c] : find(c, name)));
      const rows = find(node, "TR").map((tr) => `| ${kids(tr).map((cell) => td.turndown(cell.innerHTML).replace(/\s+/g, " ").replace(/\|/g, "\\|")).join(" | ")} |`);
      const head = `|${" --- |".repeat(kids(find(node, "TR")[0]).length)}`;
      return `\n\n${[rows[0], head, ...rows.slice(1)].join("\n")}\n\n`;
    },
  });
  // # links jump within the HTML page; in Markdown they are just their words.
  td.addRule("on-page-links", { filter: (node) => node.nodeName === "A" && (node.getAttribute("href") ?? "").startsWith("#"), replacement: (content) => content });
  td.addRule("not-content", {
    // Decoration and controls: what is aria-hidden or marked data-md-skip, icons, pictures
    // (their captions are aria-hidden duplicates of their alt), the price list's options, buttons.
    filter: (node) =>
      node.getAttribute?.("aria-hidden") === "true" || node.hasAttribute?.("data-md-skip") || node.hasAttribute?.("hidden") ||
      ["SCRIPT", "STYLE", "TEMPLATE", "SVG", "CANVAS", "BUTTON", "FORM", "FIELDSET", "DIALOG", "PICTURE", "IMG", "NOSCRIPT", "IFRAME", "VIDEO"].includes(node.nodeName.toUpperCase()),
    replacement: () => "",
  });
  return (html) => tidyMarkdown(td.turndown(absoluteLinks(mainOf(html), site)));
}

export function agentFiles(site) {
  return {
    name: "madar-agent-files",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const toMd = converter(site);
        const read = (file) => readFile(path.join(out, file), "utf8");
        const pages = { en: [], ar: [] };
        const facts = {};
        for (const lang of LANGS) {
          for (const { key, href } of PAGE_URLS.filter((u) => u.lang === lang)) {
            const html = await read(path.join(href, "index.html"));
            const m = pageFacts(html);
            if (key === "home") facts[lang] = m;
            const other = m.alternates.find((a) => a.lang !== lang && a.lang !== "x-default");
            const body = toMd(html);
            await writeFile(path.join(out, href, "index.md"), [frontMatter({ title: m.title, description: m.description, url: m.canonical, language: lang, translation: other?.href }), "", body, "", "---", "", contactLine(m, lang, site), ""].join("\n"));
            pages[lang].push({ key, lang, title: m.title, description: m.description, canonical: m.canonical, body });
          }
        }
        const closing = ["", "---", "", contactLine(facts.en, "en", site), ""];
        // The bilingual front doors: the root page, and the Free page's while there is one.
        for (const door of ["", ...(isLive("free") ? ["free/"] : [])]) {
          const html = await read(`${door}index.html`);
          const m = pageFacts(html);
          await writeFile(path.join(out, door, "index.md"), [frontMatter({ title: m.title, description: m.description, url: m.canonical, language: "en, ar" }), "", toMd(html), ...closing].join("\n"));
        }
        await writeFile(path.join(out, "404.md"), [toMd(await read("404.html")), "", `- [Sitemap](${site}/sitemap.xml)`, `- [llms.txt](${site}/llms.txt): what Madar POS is, and every page as Markdown`, ""].join("\n"));
        const input = { site, free: SHOW_FREE, home: facts.en, pages };
        await writeFile(path.join(out, "llms.txt"), llmsTxt(input));
        await writeFile(path.join(out, "llms-full.txt"), llmsFull(input));
        logger.info(`${pages.en.length + pages.ar.length} index.md files, the front doors', /404.md, llms.txt and llms-full.txt`);
      },
    },
  };
}
