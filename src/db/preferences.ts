import "server-only";
import type { Capability, Feature, Lang, Workspace } from "@/contracts/extras";
import { TWO_DAYS } from "./clock";
import { isLive, canSpeak } from "@/voice/sarvam";
import { teammateReady } from "@/understand/teammate";
import { UserError } from "./errors";
import { add, byKey, commit, edit, type Data } from "./items";
import { getSnapshot } from "./state";
import { hasExtras } from "./store";
import { isOff, left, usedUp, type ProductName } from "./usage";

const contactKey = (id: string) => `contact:${id}`;

/** The language someone speaks. Hindi until you choose another. */
export async function contactLang(sessionId: string, contactId: string | null): Promise<Lang> {
  if (!contactId || !hasExtras()) return "hi-IN";
  return (await byKey(sessionId, "preference", contactKey(contactId)))?.data.lang ?? "hi-IN";
}

async function put(sessionId: string, key: string, data: Data["preference"]): Promise<void> {
  const before = await byKey(sessionId, "preference", key);
  await commit(sessionId, [], [before ? edit(before, { data: { ...before.data, ...data } }) : add("preference", data, { key })]);
}

/** Freeze the contact language for this call, including when the board preference later changes. */
export async function pinLanguage(sessionId: string, callId: string, lang: Lang) {
  if (hasExtras()) await put(sessionId, `call:${callId}`, { lang });
}

export async function bookedLanguage(sessionId: string, callId: string, contactId: string | null) {
  if (!hasExtras()) return "hi-IN";
  return (await byKey(sessionId, "preference", `call:${callId}`))?.data.lang ?? contactLang(sessionId, contactId);
}

export async function setContactLang(sessionId: string, contactId: string, lang: Lang): Promise<void> {
  const s = await getSnapshot(sessionId);
  if (!s.contacts.some((c) => c.id === contactId)) throw new UserError(404, "We couldn't find that person.");
  await put(sessionId, contactKey(contactId), { lang });
}
export const setLanguages = (sessionId: string, langs: { uiLang?: Lang; audioLang?: Lang }) => put(sessionId, "board", langs);

const FEATURES: Record<Feature, { product: ProductName | null; instead: string }> = {
  document: { product: "document", instead: "Type or paste the promise." },
  translate: { product: "translate", instead: "Read the original words." },
  memory: { product: "memory", instead: "Search still finds shared words." },
  dictate: { product: "dictate", instead: "Type your answer." },
  speech: { product: "tts", instead: "Read the text." },
  dub: { product: "dub", instead: "Share the text or the spoken version." },
  translate_document: { product: "translate_document", instead: "Share the translated text." },
  meeting: { product: "meeting", instead: "Type what was agreed." },
  teammate: { product: "teammate", instead: "Your board already shows what to do next." },
  voice: { product: null, instead: "Type the call." },
  clip: { product: "clip", instead: "Read the quote." },
};

/** Says what works here from our own settings. It never calls Sarvam, so opening a page costs nothing. */
export async function readWorkspace(sessionId: string, createdAt: string): Promise<Workspace> {
  const s = await getSnapshot(sessionId);
  const extras = hasExtras();
  const [board, counts, full, langs] = await Promise.all([
    extras ? byKey(sessionId, "preference", "board") : null, extras ? left(sessionId) : null, extras ? usedUp() : null,
    Promise.all(s.contacts.map((c) => contactLang(sessionId, c.id))),
  ]);
  const features = Object.fromEntries(Object.entries(FEATURES).map(([name, { product, instead }]): [string, Capability] => {
    const why = !extras && product ? "This isn't set up here yet."
      : product && isOff(product) ? "This is switched off right now."
      : isLive() && name === "teammate" && !teammateReady() ? "The hosted teammate isn't set up here yet."
      : isLive() && name === "voice" && !(canSpeak("hi-IN") && process.env.SARVAM_VOICE_KEY) ? "Voice calls aren't set up here yet."
      : isLive() && !process.env.SARVAM_API_KEY ? "Sarvam isn't set up here yet."
      : (product && full?.[product]) || null;
    return [name, { state: why ? "off" : isLive() ? "live" : "sample", why, instead, left: product && counts ? Math.floor(counts[product]) : null }];
  })) as Workspace["features"];
  return {
    uiLang: board?.data.uiLang ?? "en-IN", audioLang: board?.data.audioLang ?? "hi-IN", features,
    contacts: s.contacts.map((c, i) => ({ id: c.id, name: c.name, lang: langs[i], doNotCall: c.doNotCall })),
    expiresAt: new Date(Date.parse(createdAt) + TWO_DAYS * 1000).toISOString(),
  };
}
