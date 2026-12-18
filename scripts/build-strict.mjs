#!/usr/bin/env node
// A `vite build` where a warning is a failure.
//
//   node scripts/build-strict.mjs                              # the dashboard
//   node scripts/build-strict.mjs --config vite.order.config.ts
//
// Every argument is passed to `vite build`. Its output is streamed through
// unchanged; if any line looks like a build warning, or the build itself fails,
// this exits non-zero. A warning that is right to keep belongs in the Vite config
// (a narrow onLog filter or a size budget, each with its reason), not here.
import { spawn } from "node:child_process";

/**
 * What counts as a warning line (ANSI colours stripped). Matched against the
 * lines Vite 8 / Rolldown really print:
 *   (!) Some chunks are larger than 500 kB after minification. ...
 *   (!) Your Vite config uses features that are unsupported by ...
 *   [plugin builtin:vite-reporter]                  (header of a plugin warning)
 *   [INEFFECTIVE_DYNAMIC_IMPORT] src/x.ts is ...   (a Rolldown warning code)
 *   warning: ... / Warning: ... / WARN ...          (generic tools)
 * Not matched: "✓ built in 8s", "computing gzip size...", the asset table,
 * "✨ [vite-plugin-compression]:algorithm=... compressed file successfully"
 * (it starts with a sparkle, not a bracket) or a file called warning-x.js.
 */
export const WARNING_PATTERNS = [
  /^\s*\(!\)/,
  /^\s*\[plugin [^\]]+\]/,
  /^\s*\[[A-Z][A-Z0-9_]{2,}\]/,
  /(?:^|[\s\]])(?:warning|warn)s?(?::|\s|$)/i,
];

const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;
export const isWarning = (line) => {
  const text = line.replace(ANSI, "");
  return WARNING_PATTERNS.some((pattern) => pattern.test(text));
};

function main() {
  const warnings = [];
  const child = spawn("npx", ["--no-install", "vite", "build", ...process.argv.slice(2)], {
    stdio: ["inherit", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });

  /** Streams one pipe through, checking it a line at a time. */
  const watch = (stream, out) => {
    let rest = "";
    const check = (line) => {
      if (isWarning(line)) warnings.push(line.replace(ANSI, "").trim());
    };
    stream.on("data", (chunk) => {
      out.write(chunk);
      const lines = (rest + chunk.toString()).split(/\r?\n/);
      rest = lines.pop() ?? "";
      lines.forEach(check);
    });
    stream.on("end", () => rest && check(rest));
  };
  watch(child.stdout, process.stdout);
  watch(child.stderr, process.stderr);

  child.on("error", (error) => {
    console.error(`build-strict: could not start vite: ${error.message}`);
    process.exit(1);
  });
  child.on("close", (code, signal) => {
    if (code !== 0) {
      console.error(`\nbuild-strict: the build failed (${signal ?? `exit ${code}`}).`);
      process.exit(code || 1);
    }
    if (warnings.length > 0) {
      console.error(`\nbuild-strict: ${warnings.length} build warning line(s); warnings are errors here:`);
      for (const line of warnings) console.error(`  ${line.slice(0, 200)}`);
      process.exit(1);
    }
  });
}

// Imported (to test the patterns) without running a build.
if (process.argv[1]?.endsWith("build-strict.mjs")) main();
