import { describe, expect, it } from "vitest";
import { tar, untar, tarHeader } from "@/lib/tar";

const bytes = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe("the archive's tar", () => {
  it("packs files and unpacks the same files", () => {
    const files = [
      { name: "en/index.html", body: bytes("<h1>Madar</h1>") },
      { name: "assets/site.css", body: bytes("") },
      { name: "ar/index.html", body: bytes("مدار") },
    ];
    const out = untar(tar(files));
    expect(out.map((f) => f.name)).toEqual(files.map((f) => f.name));
    expect(out.map((f) => text(f.body))).toEqual(["<h1>Madar</h1>", "", "مدار"]);
  });
  it("is made of 512-byte blocks and ends with two empty ones", () => {
    const t = tar([{ name: "a.txt", body: bytes("x") }]);
    expect(t.length % 512).toBe(0);
    expect(t.length).toBe(512 + 512 + 1024);
    expect(t.subarray(t.length - 1024).every((b) => b === 0)).toBe(true);
  });
  it("makes the same archive from the same files, every time", () => {
    const files = [{ name: "a", body: bytes("1") }, { name: "b", body: bytes("2") }];
    expect(tar(files)).toEqual(tar(files));
  });
  it("writes a ustar header: name, octal size, checksum", () => {
    const h = tarHeader("a.txt", 9);
    expect(h.length).toBe(512);
    expect(text(h.subarray(0, 5))).toBe("a.txt");
    expect(text(h.subarray(124, 135))).toBe("00000000011");
    expect(text(h.subarray(257, 262))).toBe("ustar");
    const sum = [...h].reduce((n, b, i) => n + (i >= 148 && i < 156 ? 32 : b), 0);
    expect(parseInt(text(h.subarray(148, 154)), 8)).toBe(sum);
  });
  it("splits a name longer than 100 bytes into prefix and name, and joins it back", () => {
    const long = `assets/${"deep/".repeat(22)}file-with-a-long-name.webp`;
    expect(long.length).toBeGreaterThan(100);
    const [file] = untar(tar([{ name: long, body: bytes("ok") }]));
    expect(file?.name).toBe(long);
    expect(text(file!.body)).toBe("ok");
  });
  it("refuses a name it cannot write", () => {
    expect(() => tarHeader("x".repeat(120), 1)).toThrow(/too long/);
  });
  it("skips what is not a plain file, and stops at the end blocks", () => {
    const t = tar([{ name: "a", body: bytes("1") }, { name: "b", body: bytes("22") }]);
    t[156] = "5".charCodeAt(0); // the first entry becomes a directory
    expect(untar(t).map((f) => f.name)).toEqual(["b"]);
    expect(untar(new Uint8Array(1024))).toEqual([]);
  });
  it("keeps a body's bytes exactly, across block edges", () => {
    const body = new Uint8Array(1300).map((_, i) => i % 251);
    const [file] = untar(tar([{ name: "bin", body }]));
    expect(file!.body).toEqual(body);
  });
});
