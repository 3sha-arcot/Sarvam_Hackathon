import "server-only";
import { safeUrl, send } from "./provider.ts";

/** Puts a file at a one-time address from Sarvam. Our key never goes there, because that server isn't Sarvam's. */
export async function upload(product: string, address: string, bytes: Uint8Array<ArrayBuffer>, mime: string): Promise<void> {
  const url = safeUrl(address, product);
  const azure = new URL(url).hostname.endsWith(".blob.core.windows.net"); // Azure refuses uploads without its own header
  await send(product, url, {
    method: "PUT", body: new Blob([bytes], { type: mime }), timeoutMs: 45_000, repeatable: true,
    headers: { "content-type": mime, ...((azure || product === "dubbing") && { "x-ms-blob-type": "BlockBlob" }) },
  });
}

/** What a file really is, from its first bytes. The name and type a browser sends can be wrong, or a lie. */
export function fileType(b: Uint8Array): string | null {
  const text = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (text(0, 5) === "%PDF-") return "application/pdf";
  if (b[0] === 0x89 && text(1, 4) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (text(4, 8) === "ftyp") return text(8, 11) === "M4A" ? "audio/mp4" : /^(heic|heix|mif1|avif)/.test(text(8, 12)) ? null : "video/mp4";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WAVE") return "audio/wav";
  if (text(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (text(0, 4) === "OggS") return "audio/ogg";
  return null;
}

/** A rough page count, so a long PDF is refused before it costs anything. Null when the PDF hides it. */
export function pdfPages(b: Uint8Array): number | null {
  const text = new TextDecoder("latin1").decode(b);
  const pages = text.match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  const counts = [...text.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  return Math.max(pages, ...counts) || null;
}
export const isLocked = (b: Uint8Array) => new TextDecoder("latin1").decode(b).includes("/Encrypt");

const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
};
const HIDDEN = new Set([0xe1, 0xed, 0xfe]); // EXIF and XMP, Photoshop notes, comments
/** Which way up the photo is, from 1 to 8. The only hidden detail we keep, or the photo would lie on its side. */
function wayUp(exif: Uint8Array): number {
  if (String.fromCharCode(...exif.slice(0, 4)) !== "Exif" || exif.length < 20) return 1;
  const v = new DataView(exif.buffer, exif.byteOffset + 6, exif.length - 6);
  const little = v.getUint16(0) === 0x4949;
  const list = v.getUint32(4, little);
  if (list + 2 > v.byteLength) return 1;
  for (let i = 0, at = list + 2; i < v.getUint16(list, little) && at + 12 <= v.byteLength; i++, at += 12) {
    if (v.getUint16(at, little) === 0x0112) { const n = v.getUint16(at + 8, little); return n >= 1 && n <= 8 ? n : 1; }
  }
  return 1;
}
const wayUpOnly = (n: number) => new Uint8Array([
  0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, n, 0, 0, 0, 0, 0, 0]);

function cleanJpeg(b: Uint8Array): Uint8Array | null {
  const kept: Uint8Array[] = [b.slice(0, 2)];
  let turn = 1;
  let picture = false;
  const done = () => join([...kept.slice(0, 1), ...(turn > 1 ? [wayUpOnly(turn)] : []), ...kept.slice(1), new Uint8Array([0xff, 0xd9])]);
  for (let at = 2; at + 2 <= b.length;) {
    if (b[at] !== 0xff) return null;
    const kind = b[at + 1];
    if (kind === 0xff) { at++; continue; } // padding
    if (kind === 0xd9) break; // the end. Phones hide whole extra pictures after it, so nothing past here is kept
    if (at + 4 > b.length) return null;
    let end = at + 2 + (b[at + 2] << 8 | b[at + 3]);
    if (kind === 0xe1) turn = Math.max(turn, wayUp(b.subarray(at + 4, end)));
    if (kind === 0xda) { // the picture itself runs until the next real marker
      picture = true;
      while (end < b.length && !(b[end] === 0xff && b[end + 1] > 0 && (b[end + 1] < 0xd0 || b[end + 1] > 0xd7))) end++;
    }
    if (!HIDDEN.has(kind)) kept.push(b.slice(at, end));
    at = end;
  }
  return picture ? done() : null;
}

function cleanPng(b: Uint8Array): Uint8Array | null {
  const kept = [b.slice(0, 8)];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let at = 8; at + 12 <= b.length;) {
    const end = at + 12 + v.getUint32(at);
    const kind = String.fromCharCode(...b.slice(at + 4, at + 8));
    if (end > b.length) return null;
    if (!["eXIf", "tEXt", "zTXt", "iTXt", "tIME"].includes(kind)) kept.push(b.slice(at, end));
    if (kind === "IEND") return join(kept);
    at = end;
  }
  return null;
}

/** Takes out what a photo says about itself: the place, the phone and the time. Null when the picture is damaged. */
export function withoutHidden(b: Uint8Array<ArrayBuffer>, mime: string): Uint8Array<ArrayBuffer> | null {
  if (mime !== "image/jpeg" && mime !== "image/png") return b;
  return (mime === "image/jpeg" ? cleanJpeg(b) : cleanPng(b)) as Uint8Array<ArrayBuffer> | null;
}
