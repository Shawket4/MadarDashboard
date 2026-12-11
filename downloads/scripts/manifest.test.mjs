// Builds a throwaway tree, runs manifest.mjs and manifest.py on it, and checks the result.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readlinkSync, utimesSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = mkdtempSync(path.join(tmpdir(), "dl-"));
const put = (rel, body, sidecar) => {
  const f = path.join(root, "files", rel);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, body);
  utimesSync(f, 1790000000, 1790000000);
  if (sidecar) writeFileSync(`${f}.sha256`, `${createHash("sha256").update(body).digest("hex")}  ${path.basename(f)}\n`);
};
put("pos/0.9.0/Madar-POS-0.9.0-macos.zip", "old", true);
put("pos/0.10.0/Madar-POS-0.10.0-macos.zip", "ten", true);
put("pos/0.10.0/Madar-POS-0.10.0-android.apk", "apk", true);
put("pos/0.11.0-beta.1/Madar-POS-0.11.0-beta.1-macos.zip", "beta", true);
put("dawam/1.0.2/Dawam-1.0.2-android.apk", "d", true);
put("pos/0.10.0/.hidden", "x");
// An upload cut short (sweep ADMW-W2-10): rsync --partial left the installer's first
// bytes under its final name, and its .sha256 (sent after it) never arrived. The
// newest version, so it would have become "latest".
put("pos/0.12.0/Madar-POS-0.12.0-macos.zip", "cut sh");
// A file whose .sha256 names other bytes (the whole installer; these are not it).
put("pos/0.10.0/Madar-POS-0.10.0-ios-unsigned.ipa", "ipa cut");
writeFileSync(path.join(root, "files/pos/0.10.0/Madar-POS-0.10.0-ios-unsigned.ipa.sha256"), `${createHash("sha256").update("ipa whole").digest("hex")}  x\n`);
// Windows updates: a zip with CI's signed release.json + signature beside it.
const signedZip = (version, body, { size, tag } = {}) => {
  const name = `Madar-POS-${version.split("-")[0] === version ? version : version}-windows.zip`;
  const rel = `pos/${version}/${name}`;
  put(rel, body, true);
  const text = JSON.stringify({
    schema: 1, app: "pos", platform: "windows", version: version.split("-")[0], build: 7, tag: tag ?? `v${version}`,
    url: `https://downloads.madar-pos.cloud/files/${rel}`, sha256: createHash("sha256").update(body).digest("hex"),
    size: size ?? Buffer.byteLength(body), notes: { en: "Faster", ar: "أسرع" },
  });
  writeFileSync(path.join(root, "files", `${rel}.release.json`), text);
  writeFileSync(path.join(root, "files", `${rel}.release.json.sig`), `${version}-sig\n`);
  return text;
};
const stableText = signedZip("0.10.0", "win ten");
signedZip("0.11.0-beta.1", "win beta");
signedZip("0.9.0", "win nine cut short", { size: 999999 });

const read = () => JSON.parse(readFileSync(path.join(root, "files/manifest.json"), "utf8"));
const strip = (m) => JSON.stringify({ ...m, generated: 0 });
const channel = (n) => readFileSync(path.join(root, "files/updates/pos/windows", n), "utf8");
const channels = () => ["stable.json", "beta.json", "history.json"].map(channel);
execFileSync("node", [path.join(here, "manifest.mjs"), root]);
const a = read();
const ua = channels();
execFileSync("python3", [path.join(here, "manifest.py"), root]);
const b = read();
assert.equal(strip(a), strip(b), "node and python manifests differ");
assert.deepEqual(channels(), ua, "node and python update channels differ");

const pos = a.products.pos.releases;
assert.deepEqual(pos.map((r) => r.version), ["0.11.0-beta.1", "0.10.0", "0.9.0"], "a release with no checked file is not listed");
assert.equal(pos[1].files.length, 3, "sidecars and dotfiles are not files");
assert.ok(!pos[1].files.some((f) => f.name.endsWith(".ipa")), "a file whose .sha256 names other bytes is not listed");
assert.ok(pos.every((r) => r.files.every((f) => !/\.(sha256|release\.json|sig)$/.test(f.name))), "no sidecar on the page");
assert.ok(!("updates" in a.products), "the update channels are not a product");
const ten = pos[1].files.find((f) => f.name === "Madar-POS-0.10.0-macos.zip");
assert.equal(ten.sha256, createHash("sha256").update("ten").digest("hex"));
assert.equal(ten.tag, "v0.10.0");
assert.equal(a.products.dawam.releases[0].tag, "staff-v1.0.2");
assert.equal(ten.latest, "/files/pos/latest/Madar-POS-latest-macos.zip", "latest follows the newest stable release, not the beta");
assert.equal(readlinkSync(path.join(root, "files/pos/latest/Madar-POS-latest-macos.zip")), "../0.10.0/Madar-POS-0.10.0-macos.zip");
// The update channels: the signed text and signature exactly as uploaded.
const stable = JSON.parse(channel("stable.json"));
assert.equal(stable.version, "0.10.0", "stable skips the beta");
assert.equal(stable.release, stableText, "the signed bytes, unchanged");
assert.equal(stable.signature, "0.10.0-sig");
assert.equal(JSON.parse(channel("beta.json")).version, "0.11.0-beta.1", "beta takes the newest");
const history = JSON.parse(channel("history.json"));
assert.deepEqual(history.releases.map((r) => r.version), ["0.11.0-beta.1", "0.10.0"], "a zip that is not the signed one is never offered");
// The check is remembered by size and mtime, so a rebuild does not hash every file
// again; a file that changes is hashed again and dropped when it no longer matches.
const cache = JSON.parse(readFileSync(path.join(root, "files/.sha256-checked.json"), "utf8"));
assert.ok(cache["pos/0.10.0/Madar-POS-0.10.0-macos.zip"], "checked hashes are remembered");
writeFileSync(path.join(root, "files/pos/0.10.0/Madar-POS-0.10.0-macos.zip"), "tem");
utimesSync(path.join(root, "files/pos/0.10.0/Madar-POS-0.10.0-macos.zip"), 1790000500, 1790000500);
for (const [cmd, script] of [["node", "manifest.mjs"], ["python3", "manifest.py"]]) {
  execFileSync(cmd, [path.join(here, script), root]);
  const names = read().products.pos.releases.find((r) => r.version === "0.10.0").files.map((f) => f.name);
  assert.ok(!names.includes("Madar-POS-0.10.0-macos.zip"), `${script}: a file changed since its .sha256 is dropped`);
}
console.log("manifest tests ok");
