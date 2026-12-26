import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { secretFor } from "./accounts";

/**
 * What a reply link carries: which board, which call, and until when. It's encrypted, because the board's
 * ID is also the cookie that opens the board.
 */
export interface Sealed { sessionId: string; callId: string; expires: number }

const key = () => createHash("sha256").update(secretFor("reply-link")).digest();
const bytes = (uuid: string) => Buffer.from(uuid.replaceAll("-", ""), "hex");
const uuid = (b: Buffer) => b.toString("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

export function seal({ sessionId, callId, expires }: Sealed): string {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv);
  const until = Buffer.alloc(4);
  until.writeUInt32BE(Math.floor(expires / 1000));
  const body = Buffer.concat([cipher.update(Buffer.concat([bytes(sessionId), bytes(callId), until])), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Null for anything we didn't make. */
export function open(token: string): Sealed | null {
  const all = Buffer.from(token, "base64url");
  if (all.length !== 12 + 16 + 36) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), all.subarray(0, 12));
    decipher.setAuthTag(all.subarray(12, 28));
    const body = Buffer.concat([decipher.update(all.subarray(28)), decipher.final()]);
    return { sessionId: uuid(body.subarray(0, 16)), callId: uuid(body.subarray(16, 32)), expires: body.readUInt32BE(32) * 1000 };
  } catch { return null; }
}
