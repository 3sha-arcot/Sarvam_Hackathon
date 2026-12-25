import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import type { AppState, Role } from "@/contracts/types";
import { UserError } from "./errors";
import { indianToday } from "./clock";
import { gameTask, kitchenStory, STORY_START } from "./seed";
import { store } from "./store";

const COOKIE = "kal_pakka";
const TWO_DAYS = 2 * 24 * 60 * 60;

export interface Session { id: string; today: string; kind: AppState["kind"] }

/** Finds the visitor from their cookie. Throws a 401 if they haven't started yet. */
export async function getSession(req: NextRequest): Promise<Session> {
  const id = z.uuid().safeParse(req.cookies.get(COOKIE)?.value);
  const found = id.success ? await store().load(id.data) : null;
  if (!id.success || !found) throw new UserError(401, "Please start the story first.");
  return { id: id.data, today: found.today, kind: found.kind };
}

/** Start a fresh story or role-based game and expire old visitor data. */
export async function startStory(role?: Role): Promise<string> {
  await store().deleteSessionsBefore(new Date(Date.now() - TWO_DAYS * 1000).toISOString());
  const id = crypto.randomUUID();
  await store().createSession(id, role ? "game" : "story", role ? indianToday() : STORY_START);
  await store().apply(id, role ? gameTask(role, () => crypto.randomUUID()) : kitchenStory(() => crypto.randomUUID()));
  return id;
}

/** The browser can send this cookie back, but no script on the page can read it. */
export const sessionCookie = (id: string) =>
  `${COOKIE}=${id}; Path=/; Max-Age=${TWO_DAYS}; HttpOnly; SameSite=Lax` +
  (process.env.NODE_ENV === "production" ? "; Secure" : "");
