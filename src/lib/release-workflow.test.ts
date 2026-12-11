/**
 * The desktop release's mirror to downloads.madar-pos.cloud (sweep ADMW-W2-10).
 * With `rsync --partial`, an upload cut short kept the installer's first bytes
 * under its final name; the next rebuild (any product's) listed it, with a
 * SHA-256 of the cut file, and pointed "latest" at it. Without it, rsync writes
 * each file to a temporary name, checks it, and only then renames it into place.
 * The box's manifest (downloads/scripts/manifest.py) also lists a file only when
 * its .sha256 names its bytes.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const yml = readFileSync(".github/workflows/release.yml", "utf8");
const publish = yml.slice(yml.indexOf("publish-downloads:"));

describe("the downloads upload", () => {
  it("never keeps a cut file under its final name", () => {
    const rsync = publish.match(/\brsync\s[^\n]*/g) ?? [];
    expect(rsync.length).toBeGreaterThan(0);
    for (const line of rsync) expect(line).not.toMatch(/--partial(?!-dir=\.)|--inplace|--append/);
  });

  it("sends each file's .sha256 beside it", () => {
    expect(publish).toMatch(/sha256sum "\$n" > "\$n\.sha256"/);
  });
});
