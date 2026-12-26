import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import type { AppState, Role } from "@/contracts/types";
import { accounts, getAccount, savedBoard, type Account } from "./accounts";
import { UserError } from "./errors";
import { indianToday, TWO_DAYS } from "./clock";
import { gameTask, kitchenStory, STORY_START } from "./seed";
import { store } from "./store";

const COOKIE = "kal_pakka";

export interface Session { id: string; today: string; kind: AppState["kind"] }

/** Finds the visitor from their cookie. Throws a 401 if they haven't started yet. */
export async function getSession(req: NextRequest): Promise<Session> {
  const cookie = z.uuid().safeParse(req.cookies.get(COOKIE)?.value);
  let id = cookie.success ? cookie.data : null;
  let found = id ? await store().load(id) : null;
  if (!found) { // signed in, but the board's cookie is gone
    const account = await getAccount(req);
    id = account && await savedBoard(account);
    found = id ? await store().load(id) : null;
  }
  if (!id || !found) throw new UserError(401, "Please start the story first.");
  return { id, today: await upToDate(id, found), kind: found.kind };
}

/** Your own board follows the real calendar. Returns the day it is on that board. */
export async function upToDate(id: string, board: { kind: AppState["kind"]; today: string }): Promise<string> {
  const real = indianToday();
  if (board.kind !== "own" || board.today >= real) return board.today;
  await store().setToday(id, real);
  return real;
}

/** Vercel sets this header itself, so a visitor can't fake it. */
export const visitorIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";

/** Another website can't start or change anything from a visitor's browser. */
export function ownSite(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") throw new UserError(403, "Not allowed.");
}

/** For anything that costs money or changes something. */
export async function getVisitor(req: NextRequest): Promise<Session & { sessionId: string; ip: string }> {
  ownSite(req);
  const session = await getSession(req);
  return { ...session, sessionId: session.id, ip: visitorIp(req) };
}

/** Starts a fresh story, a role-based game or an empty board, and removes old visitors' data. */
export async function startStory(role?: Role, own = false): Promise<string> {
  await store().deleteSessionsBefore(new Date(Date.now() - TWO_DAYS * 1000).toISOString());
  const id = crypto.randomUUID();
  await store().createSession(id, own ? "own" : role ? "game" : "story", role || own ? indianToday() : STORY_START);
  if (!own) await store().apply(id, role ? gameTask(role, () => crypto.randomUUID()) : kitchenStory(() => crypto.randomUUID()));
  return id;
}

/**
 * The account's board, made if it has none. `from` is the board in this browser before signing in:
 * your own board comes with you. The sample story doesn't, because its dates aren't real.
 */
export async function accountBoard(account: Account, from?: string | null): Promise<string> {
  const saved = await savedBoard(account);
  if (saved) return saved;
  const mine = from && z.uuid().safeParse(from).success ? await store().load(from) : null;
  const id = mine?.kind === "own" ? from! : await startStory(undefined, true);
  await store().keepSession(id);
  await accounts().update(account.id, { sessionId: id });
  return id;
}

/** The board's session in this browser's cookie, whether or not it still exists. */
export const boardCookie = (req: NextRequest) => req.cookies.get(COOKIE)?.value ?? null;

/** The browser can send this cookie back, but no script on the page can read it. */
export const sessionCookie = (id: string, seconds = TWO_DAYS) =>
  `${COOKIE}=${id}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax` +
  (process.env.NODE_ENV === "production" ? "; Secure" : "");
