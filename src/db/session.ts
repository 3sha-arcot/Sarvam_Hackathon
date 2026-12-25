import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import type { AppState } from "@/contracts/types";
import { UserError } from "./errors";
import { kitchenStory, STORY_START } from "./seed";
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

/** A fresh copy of the sample story. An older copy is left alone, so this also means "start again". */
export async function startStory(): Promise<string> {
  const id = crypto.randomUUID();
  await store().createSession(id, "story", STORY_START);
  await store().apply(id, kitchenStory(() => crypto.randomUUID()));
  return id;
}

/** The browser can send this cookie back, but no script on the page can read it. */
export const sessionCookie = (id: string) =>
  `${COOKIE}=${id}; Path=/; Max-Age=${TWO_DAYS}; HttpOnly; SameSite=Lax` +
  (process.env.NODE_ENV === "production" ? "; Secure" : "");
