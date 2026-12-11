/**
 * The desktop and Android apps (the Tauri shell) reach the API at its own
 * origin, whatever the build's `VITE_API_URL` says (sweep ADMW-W2-1).
 *
 * The production build calls the API same-origin at `/api` (nginx proxies it on
 * madar-pos.cloud), and the shell was built with that same file. In the shell
 * the page is the app's own bundle (`tauri://localhost`, `http(s)://tauri.localhost`),
 * so `/api/auth/login` asked the app's files and nobody could sign in.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnv } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHELL_API_URL, apiBaseFor, isShellPage } from "./env";

const SHELL_PAGES = [
  { protocol: "tauri:", hostname: "localhost" }, // macOS, Linux, iOS
  { protocol: "http:", hostname: "tauri.localhost" }, // Windows, Android
  { protocol: "https:", hostname: "tauri.localhost" }, // either, with useHttpsScheme
];

describe("the shell's API base", () => {
  it("is the API's own origin, never a path the shell's bundle would answer", () => {
    expect(SHELL_API_URL).toMatch(/^https:\/\/[^/]+$/);
  });

  it("a page served from the shell's bundle is the shell", () => {
    for (const page of SHELL_PAGES) expect(isShellPage(page, false), JSON.stringify(page)).toBe(true);
    // The Tauri runtime itself, whatever the page's origin (tauri dev serves Vite's).
    expect(isShellPage({ protocol: "http:", hostname: "localhost" }, true)).toBe(true);
  });

  it("a web page is not", () => {
    expect(isShellPage({ protocol: "https:", hostname: "madar-pos.cloud" }, false)).toBe(false);
    expect(isShellPage({ protocol: "http:", hostname: "localhost" }, false)).toBe(false);
  });

  it("THE GUARD: the production build's API base resolves absolute in the shell", () => {
    // What `vite build` (and so `tauri build`, through beforeBuildCommand) reads.
    const prod = loadEnv("production", process.cwd(), "VITE_").VITE_API_URL;
    expect(prod, ".env.production names an API base").toBeTruthy();
    for (const page of SHELL_PAGES) {
      const base = apiBaseFor(prod, isShellPage(page, false));
      expect(base, `shell at ${page.protocol}//${page.hostname}`).toMatch(/^https:\/\//);
    }
  });

  it("an absolute base is kept as it is (local development, the demo)", () => {
    expect(apiBaseFor("http://localhost:8080", true)).toBe("http://localhost:8080");
    expect(apiBaseFor("https://demo-api.madar-pos.cloud", true)).toBe("https://demo-api.madar-pos.cloud");
  });

  it("the web keeps its same-origin /api", () => {
    expect(apiBaseFor("/api", false)).toBe("/api");
  });
});

describe("the env the app reads", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
    vi.resetModules();
  });

  it("in the shell, a /api build calls the API's origin", async () => {
    vi.stubEnv("VITE_API_URL", "/api");
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    vi.resetModules();
    const { env } = await import("./env");
    expect(env.VITE_API_URL).toBe(SHELL_API_URL);
  });

  it("on the web, the same build keeps /api", async () => {
    vi.stubEnv("VITE_API_URL", "/api");
    vi.resetModules();
    const { env } = await import("./env");
    expect(env.VITE_API_URL).toBe("/api");
  });
});

/**
 * The release workflow builds the shell with the API's origin too, so the
 * bundle itself carries it (the smoke step greps for it), and the shell's CSP
 * lets the page call it.
 */
describe("the release workflow and the shell's config", () => {
  const yml = readFileSync(".github/workflows/release.yml", "utf8");
  /** Each step's text, by its name. */
  const steps = yml.split(/\n(?=\s*- name:)/);
  const step = (re: RegExp) => steps.filter((s) => re.test(s));

  it("every Tauri build step passes the API's origin as VITE_API_URL", () => {
    const builds = [...step(/tauri-apps\/tauri-action/), ...step(/tauri android build/)];
    expect(builds).toHaveLength(2);
    for (const s of builds) {
      const v = /^\s*VITE_API_URL:\s*(\S+)\s*$/m.exec(s)?.[1];
      expect(v, s.split("\n")[0]).toMatch(/^https:\/\/[^/]+$/);
      expect(v).toBe(SHELL_API_URL);
    }
  });

  it("each release job checks the built bundle for that origin (the APK before its upload)", () => {
    const jobs = yml.split(/\n(?= {2}[a-z-]+:\n)/);
    for (const name of ["build-and-release", "build-android"]) {
      const job = jobs.find((j) => j.trimStart().startsWith(`${name}:`)) ?? "";
      expect(job, name).toMatch(/node scripts\/check-shell-api\.mjs dist/);
    }
    const android = jobs.find((j) => j.trimStart().startsWith("build-android:")) ?? "";
    expect(android.indexOf("check-shell-api")).toBeLessThan(android.indexOf("Upload APK to Release"));
  });

  it("the shell's CSP lets the page call the API's origin", () => {
    const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as { app: { security: { csp: string } } };
    const connect = /connect-src ([^;]+)/.exec(conf.app.security.csp)?.[1].split(/\s+/) ?? [];
    expect(connect).toContain(SHELL_API_URL);
  });
});

/**
 * The class: everything that builds an API URL reads `env.VITE_API_URL` (the
 * resolved base), never `import.meta.env.VITE_API_URL` (the build's raw value,
 * a path the shell cannot use).
 */
describe("every reader of the API base goes through env", () => {
  it("no file outside data/config/env.ts reads import.meta.env.VITE_API_URL", async () => {
    const { readdirSync, statSync } = await import("node:fs");
    const { relative } = await import("node:path");
    const root = join(__dirname, "../../..");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) {
          if (name !== "generated" && name !== "node_modules") walk(p);
        } else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
          const rel = relative(root, p);
          if (rel === join("src", "data", "config", "env.ts")) continue;
          if (/import\.meta\.env\.VITE_API_URL|import\.meta\.env as [^)]*\)\.VITE_API_URL/.test(readFileSync(p, "utf8"))) offenders.push(rel);
        }
      }
    };
    walk(join(root, "src"));
    expect(offenders).toEqual([]);
  });
});

/** The smoke check the release runs on the shell's dist/ (scripts/check-shell-api.mjs). */
describe("check-shell-api", () => {
  const dist = (js: string) => {
    const root = mkdtempSync(join(tmpdir(), "shell-dist-"));
    mkdirSync(join(root, "assets"));
    writeFileSync(join(root, "assets", "index-abc.js"), js);
    return root;
  };

  it("reads the base whatever quotes the minifier used", async () => {
    const { bakedApiBases } = await import("../../../scripts/check-shell-api.mjs");
    expect(bakedApiBases("var e={MODE:`production`,VITE_API_URL:`https://api.madar-pos.cloud`};")).toEqual(["https://api.madar-pos.cloud"]);
    expect(bakedApiBases('{VITE_API_URL:"/api",VITE_APP_NAME:"Madar"}')).toEqual(["/api"]);
  });

  it("passes the shell's build and refuses the web's", async () => {
    const { checkShellDist } = await import("../../../scripts/check-shell-api.mjs");
    expect(checkShellDist(dist("var e={VITE_API_URL:`https://api.madar-pos.cloud`}"), SHELL_API_URL).ok).toBe(true);
    expect(checkShellDist(dist("var e={VITE_API_URL:`/api`}"), SHELL_API_URL).ok).toBe(false);
    expect(checkShellDist(dist("console.log(1)"), SHELL_API_URL).ok).toBe(false);
    expect(checkShellDist(dist("var e={VITE_API_URL:`/api`}"), "/api").ok).toBe(false);
  });
});
