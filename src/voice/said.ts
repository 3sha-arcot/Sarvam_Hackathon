import "server-only";
import type { Turn } from "@/contracts/types";
import type { SavedCall } from "@/db/store";
import { getTranscript, isInteractionId } from "./sarvam";

const WAIT_MS = 5000;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const spoken = (turns: Turn[]) => turns.filter((t) => t.who === "contact").length;

/**
 * Just after hanging up, Sarvam's transcript can be empty, or still miss some of their lines.
 * So we read it again until it has every line the browser heard, or time runs out.
 */
async function transcript(interactionId: string, heard: number, lang?: string): Promise<Turn[] | null> {
  const deadline = Date.now() + WAIT_MS;
  while (true) {
    const turns = await getTranscript(interactionId, lang).catch(() => null);
    if (turns && spoken(turns) >= heard) return turns;
    // Never replace a complete browser conversation with a partial provider response.
    if (Date.now() >= deadline) return null;
    await pause(500);
  }
}

/**
 * What was said on a call. Our server saved every typed line, and Sarvam writes down every voice call.
 * We use the browser's own version only when Sarvam's isn't there, because a visitor could change it.
 */
export async function whatWasSaid(call: SavedCall & { variables?: Record<string, string> }, browser: { turns: Turn[]; interactionId?: string | null }): Promise<Turn[]> {
  if (call.turns.length > 0) return call.turns;
  if (!call.urlIssued) return []; // nobody spoke and nobody typed
  const id = browser.interactionId;
  return (id && isInteractionId(id) ? await transcript(id, spoken(browser.turns), call.variables?.language) : null) ?? browser.turns;
}
