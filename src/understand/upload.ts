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
