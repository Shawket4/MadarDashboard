/**
 * A tar writer and reader for the offline archive (ustar: a 512-byte header before each
 * file, bodies padded to 512 bytes, two empty blocks at the end). The build writes the
 * archive (integrations/pack.mjs) and the service worker reads it (sw/sw.ts): one module, so
 * the two cannot disagree. Times are zero, so the same files always make the same archive
 * (its name is its content hash). Pure: bytes in, bytes out.
 */
const BLOCK = 512;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface TarFile {
  name: string;
  body: Uint8Array;
}

function put(header: Uint8Array, text: string, at: number, max: number) {
  const bytes = encoder.encode(text);
  if (bytes.length > max) throw new Error(`tar: "${text}" does not fit ${max} bytes`);
  header.set(bytes, at);
}

/** One file's header. A name over 100 bytes is split at a slash into prefix (155) and name (100). */
export function tarHeader(name: string, size: number): Uint8Array {
  let base = name;
  let prefix = "";
  if (encoder.encode(name).length > 100) {
    // The last slash that leaves a prefix of at most 155 bytes and a name of at most 100.
    let cut = -1;
    for (let i = name.indexOf("/"); i >= 0; i = name.indexOf("/", i + 1)) {
      if (encoder.encode(name.slice(0, i)).length <= 155 && encoder.encode(name.slice(i + 1)).length <= 100) cut = i;
    }
    if (cut < 0) throw new Error(`tar: name too long: ${name}`);
    prefix = name.slice(0, cut);
    base = name.slice(cut + 1);
  }
  const h = new Uint8Array(BLOCK);
  put(h, base, 0, 100);
  put(h, "0000644\0", 100, 8);
  put(h, "0000000\0", 108, 8);
  put(h, "0000000\0", 116, 8);
  put(h, `${size.toString(8).padStart(11, "0")}\0`, 124, 12);
  put(h, "00000000000\0", 136, 12);
  h.fill(0x20, 148, 156); // the checksum counts its own field as spaces
  put(h, "0", 156, 1);
  put(h, "ustar\0", 257, 6);
  put(h, "00", 263, 2);
  put(h, prefix, 345, 155);
  let sum = 0;
  for (const b of h) sum += b;
  put(h, `${sum.toString(8).padStart(6, "0")}\0 `, 148, 8);
  return h;
}

/** The archive of `files`, in the order given. */
export function tar(files: readonly TarFile[]): Uint8Array {
  const padded = (n: number) => Math.ceil(n / BLOCK) * BLOCK;
  const out = new Uint8Array(files.reduce((n, f) => n + BLOCK + padded(f.body.length), 0) + 2 * BLOCK);
  let at = 0;
  for (const f of files) {
    out.set(tarHeader(f.name, f.body.length), at);
    out.set(f.body, at + BLOCK);
    at += BLOCK + padded(f.body.length);
  }
  return out;
}

/** The plain files in an archive. */
export function untar(bytes: Uint8Array): TarFile[] {
  const files: TarFile[] = [];
  const field = (head: Uint8Array, at: number, length: number) => {
    const part = head.subarray(at, at + length);
    const end = part.indexOf(0);
    return decoder.decode(end < 0 ? part : part.subarray(0, end));
  };
  for (let at = 0; at + BLOCK <= bytes.length; ) {
    const head = bytes.subarray(at, at + BLOCK);
    const name = field(head, 0, 100);
    if (!name) break; // the empty blocks at the end
    const prefix = field(head, 345, 155);
    const size = parseInt(field(head, 124, 12).trim() || "0", 8);
    const kind = field(head, 156, 1);
    at += BLOCK;
    if (kind === "0" || kind === "") files.push({ name: prefix ? `${prefix}/${name}` : name, body: bytes.slice(at, at + size) });
    at += Math.ceil(size / BLOCK) * BLOCK;
  }
  return files;
}
