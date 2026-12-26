import { timingSafeEqual } from "node:crypto";

/** False when the secret isn't set, so a missing setting never opens a door. */
export function matches(given: string | null, secret: string | undefined): boolean {
  if (!given || !secret) return false;
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
