import "server-only";
import { ProviderError } from "@/understand/provider";
import { isLive } from "@/voice/sarvam";
import { indianMidnight } from "./clock";
import { UserError } from "./errors";
import { hashIp } from "./limits";
import { store, type Caps } from "./store";

/** Sarvam's pay-as-you-go prices in paise, without GST, read on 26 December 2026. Change the name when you change a price. */
const PRICES = "2026-12-26";

/** `least` is the smallest part of a unit that gets counted, for what is priced by its length. */
interface Product { paise: number; session: number; ip: number; all: number; unit: string; least?: number }
/** What one unit costs and how many you get a day. Voice calls keep their own limits in limits.ts. */
const PRODUCTS = {
  document: { unit: "file, up to 10 pages", paise: 500, session: 4, ip: 8, all: 40 },
  quotation: { unit: "file, up to 10 pages", paise: 1000, session: 2, ip: 4, all: 20 },
  translate_document: { unit: "page", paise: 500, session: 6, ip: 12, all: 40 },
  translate: { unit: "1,000 letters", paise: 200, session: 60, ip: 120, all: 600, least: 0.1 },
  detect: { unit: "text", paise: 4, session: 40, ip: 80, all: 600 },
  saaras: { unit: "clip, up to 30 seconds", paise: 49, session: 8, ip: 16, all: 100 },
  dictate: { unit: "clip, up to 30 seconds", paise: 25, session: 8, ip: 16, all: 100 },
  tts: { unit: "clip, up to 1,500 letters", paise: 300, session: 8, ip: 16, all: 100, least: 0.2 },
  memory: { unit: "search", paise: 5, session: 40, ip: 80, all: 600 },
  meeting: { unit: "recording, up to 8 minutes", paise: 500, session: 1, ip: 2, all: 10 },
  dub: { unit: "clip, up to 30 seconds", paise: 4000, session: 1, ip: 2, all: 5 }, // billed by the minute, so a whole one
  teammate: { unit: "plan", paise: 500, session: 3, ip: 6, all: 40 }, // its price isn't published per run, so this is a guess
  clip: { unit: "clip", paise: 100, session: 4, ip: 8, all: 40 },
  // Estimated per-turn reservations, using the same allowance as Khud Ko Call.
  room: { unit: "turn of Panchayat", paise: 100, session: 40, ip: 80, all: 300 },
  dangal: { unit: "turn of Bahana Dangal", paise: 100, session: 40, ip: 80, all: 300 },
  read: { unit: "text", paise: 5, session: 60, ip: 120, all: 1000 }, // Prism and sarvam-105b
  mirror: { unit: "turn of Khud Ko Call", paise: 100, session: 40, ip: 80, all: 300 }, // hearing, Prism, chat and one spoken line
} satisfies Record<string, Product>;
export type ProductName = keyof typeof PRODUCTS;
export const priceOf = (name: ProductName, units = 1) => PRODUCTS[name].paise * units;

/** SARVAM_OFF=dub,teammate turns those off at once. SARVAM_OFF=all turns off everything but Phase 4. */
export function isOff(name: ProductName): boolean {
  const off = (process.env.SARVAM_OFF ?? "").split(",").map((s) => s.trim());
  return off.includes("all") || off.includes(name);
}

function dailyPaise(): number {
  const rupees = Number(process.env.DAILY_RUPEES ?? 100);
  return Number.isFinite(rupees) ? rupees * 100 : 0; // a typo must never mean "no limit"
}

const FULL = {
  session: "You've used today's share of this. It comes back tomorrow.",
  ip: "This connection has used today's share of this. It comes back tomorrow.",
  all: "Everyone's share of this is used up for today. It comes back tomorrow.",
  budget: "Kal Pakka has spent its budget for today. It comes back tomorrow.",
};

export interface Visitor { sessionId: string; ip: string }

/**
 * Runs something that costs money, inside today's limits. The money is set aside first.
 * If Sarvam did no work, it's given back. If we can't tell, it stays counted.
 */
export async function paid<T>(who: Visitor, name: ProductName, units: number, work: () => Promise<T>): Promise<T> {
  if (isOff(name)) throw new UserError(503, "This is switched off right now.");
  const { session, ip, all, paise } = PRODUCTS[name];
  const id = crypto.randomUUID();
  const caps: Caps = { session, ip, all, paise: dailyPaise() };
  const full = await store().reserve({
    id, sessionId: who.sessionId, ipHash: hashIp(who.ip || "unknown"), product: name, units,
    paise: isLive() ? paise * units : 0, prices: PRICES,
  }, caps, indianMidnight()); // the real day, so jumping ahead in the story never resets a limit
  if (full) throw new UserError(429, FULL[full]);
  try {
    const result = await work();
    await store().settle(id, "spent");
    return result;
  } catch (err) {
    const refused = !(err instanceof ProviderError) || !["timeout", "down", "malformed"].includes(err.code);
    await store().settle(id, refused ? "released" : "unknown");
    throw err;
  }
}

/** How many are left today on this board. */
export async function left(sessionId: string): Promise<Record<ProductName, number>> {
  const used = await store().used(sessionId, indianMidnight());
  return Object.fromEntries(Object.entries(PRODUCTS).map(([name, p]) =>
    [name, Math.max(0, p.session - (used[name] ?? 0))])) as Record<ProductName, number>;
}

/** What nobody can use any more today, and why. It says beforehand what `paid` would say when you try. */
export async function usedUp(): Promise<Partial<Record<ProductName, string>>> {
  const { units, paise } = await store().usedByAll(indianMidnight());
  return Object.fromEntries(Object.entries(PRODUCTS as Record<string, Product>).flatMap(([name, p]) => {
    const { least = 1 } = p;
    if ((units[name] ?? 0) + least > p.all) return [[name, FULL.all]];
    return isLive() && paise + p.paise * least > dailyPaise() ? [[name, FULL.budget]] : [];
  }));
}

const SAY: Partial<Record<ProviderError["code"], [number, string]>> = {
  off: [503, "This isn't set up here yet."],
  denied: [503, "Sarvam hasn't opened this for our account yet."],
  no_credits: [503, "Our Sarvam credits have run out."],
  busy: [429, "Sarvam is busy. Please try again in a minute."],
  timeout: [504, "Sarvam took too long. Please try again in a minute."],
};
/** Turns a failure at Sarvam into a sentence that ends with what to do instead. */
export function explain(err: unknown, instead: string): UserError {
  if (err instanceof UserError) return err;
  if (!(err instanceof ProviderError)) console.error("A paid step failed:", err instanceof Error ? err.message : "unknown error");
  const [status, line] = (err instanceof ProviderError && SAY[err.code]) || [502, "Sarvam couldn't do that."];
  return new UserError(status, `${line} ${instead}`);
}
