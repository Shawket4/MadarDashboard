/**
 * Every page carries the Content-Security-Policy (deploy/nginx/README.md,
 * CLAUDE.md "Content-Security-Policy"). In nginx a location with an add_header
 * of its own inherits none of the server's, so the rule is structural: wherever
 * a vhost includes the security headers snippet, the CSP snippet follows.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const nginx = join(process.cwd(), "deploy/nginx");
const policyOf = (snippet: string) =>
  readFileSync(join(nginx, snippet), "utf8").match(/add_header Content-Security-Policy(?:-Report-Only)? "([^"]*)"/)?.[1];

describe("the Content-Security-Policy", () => {
  it("follows the security headers wherever a vhost includes them", () => {
    const vhosts = readdirSync(nginx).filter((f) => f.includes("madar-pos.cloud"));
    expect(vhosts.length).toBeGreaterThan(0);
    for (const f of vhosts) {
      const lines = readFileSync(join(nginx, f), "utf8").split("\n");
      lines.forEach((line, i) => {
        if (!line.includes("include snippets/madar-security-headers.conf;")) return;
        // demo serves the dashboard's demo bundle; it carries no security snippet today.
        expect(lines[i + 1], `${f}:${i + 2}`).toMatch(/include snippets\/madar-csp-(public|dashboard)\.conf;/);
      });
      // Never a hand-copied policy: the snippet is the one place it lives.
      expect(lines.some((l) => l.includes("add_header Content-Security-Policy")), f).toBe(false);
    }
  });

  it("reaches get's service worker from the nginx snippet, not from a copy", () => {
    // The build reads the snippet and writes it into sw.js (site/integrations/pack.mjs);
    // site/scripts/verify.mjs compares the built worker's policy with the vhost's.
    const pack = readFileSync(join(process.cwd(), "site/integrations/pack.mjs"), "utf8");
    expect(pack).toContain("deploy/nginx/madar-csp-public.conf");
    expect(policyOf("madar-csp-public.conf")).toMatch(/script-src 'self'/);
    const sw = readFileSync(join(process.cwd(), "site/sw/sw.ts"), "utf8");
    expect(sw).not.toMatch(/default-src/);
  });

  it("reports the dashboard's violations without blocking them, for now", () => {
    const s = readFileSync(join(nginx, "madar-csp-dashboard.conf"), "utf8");
    expect(s).toMatch(/Content-Security-Policy-Report-Only/);
    expect(policyOf("madar-csp-dashboard.conf")).toMatch(/report-uri https:\/\/sentry\.madar-pos\.cloud\//);
  });
});
