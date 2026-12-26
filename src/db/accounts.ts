import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import type { PetCopy } from "@/core/pet-copy";
import { db } from "./client";
import { store } from "./store";

/** What the Telegram bot remembers about one chat. */
export interface BotState {
  /** Telegram sends an update again if we were slow, so the last one is remembered. */
  lastUpdate?: number;
  waiting?: { kind: "draft"; id: string; draft: unknown } | { kind: "answer"; taskId: string } | null;
  /** Keys of what it has already sent, such as a reminder that rang. */
  sent?: string[];
}

export interface Account {
  id: string;
  signInId: string;
  name: string;
  sessionId: string | null;
  pet: PetCopy | null;
  telegramChat: string | null;
  linkCode: string | null;
  linkExpires: string | null;
  bot: BotState;
}
export type AccountEdit = Partial<Omit<Account, "id" | "signInId">>;

interface Accounts {
  create(account: Account): Promise<void>;
  find(by: "id" | "signInId" | "telegramChat" | "linkCode", value: string): Promise<Account | null>;
  update(id: string, edit: AccountEdit): Promise<void>;
  remove(id: string): Promise<void>;
  /** Everyone who has connected a chat. */
  withTelegram(): Promise<Account[]>;
}

const COLUMN: Record<keyof Account, string> = {
  id: "id", signInId: "sign_in_id", name: "name", sessionId: "session_id", pet: "pet", telegramChat: "telegram_chat",
  linkCode: "link_code", linkExpires: "link_expires", bot: "bot",
};
const SELECT = Object.entries(COLUMN).map(([name, column]) => (name === column ? name : `${name}:${column}`)).join(", ");
const toRow = (edit: Partial<Account>) =>
  Object.fromEntries(Object.entries(edit).map(([k, v]) => [COLUMN[k as keyof Account], v]));

async function run<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`Database: ${error.message}`);
  return data;
}

const inSupabase: Accounts = {
  async create(account) { await run(db().from("accounts").insert(toRow(account))); },
  async find(by, value) {
    return run(db().from("accounts").select(SELECT).eq(COLUMN[by], value).maybeSingle<Account>());
  },
  async update(id, edit) { await run(db().from("accounts").update(toRow(edit)).eq("id", id)); },
  async remove(id) { await run(db().from("accounts").delete().eq("id", id)); },
  async withTelegram() {
    return await run(db().from("accounts").select(SELECT).not("telegram_chat", "is", null).returns<Account[]>()) ?? [];
  },
};

const kept = globalThis as typeof globalThis & { kalPakkaAccounts?: Map<string, Account> };
const all = () => (kept.kalPakkaAccounts ??= new Map());
const inMemory: Accounts = {
  async create(account) { all().set(account.id, structuredClone(account)); },
  async find(by, value) { return structuredClone([...all().values()].find((a) => a[by] === value) ?? null); },
  async update(id, edit) { const found = all().get(id); if (found) Object.assign(found, structuredClone(edit)); },
  async remove(id) { all().delete(id); },
  async withTelegram() { return structuredClone([...all().values()].filter((a) => a.telegramChat)); },
};

const hasDatabase = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const accounts = (): Accounts => (hasDatabase() ? inSupabase : inMemory);

/** Sign-in stays off until the database has the accounts table. */
export const accountsOn = () => process.env.ACCOUNTS === "1" && (hasDatabase() || process.env.NODE_ENV !== "production");

/** Kept boards and signed cookies last this long, in seconds. */
export const SIGNED_IN = 30 * 24 * 60 * 60;
const COOKIE = "kp_account";

/** A separate key for each use, made from the one secret the server already has. */
export const secretFor = (use: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "local-development-only").update(use).digest();

const sign = (text: string) => createHmac("sha256", secretFor("account-cookie")).update(text).digest("base64url");

const cookie = (value: string, seconds: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax` +
  (process.env.NODE_ENV === "production" ? "; Secure" : "");

export function accountCookie(id: string, now = Date.now()): string {
  const text = `${id}.${Math.floor(now / 1000) + SIGNED_IN}`;
  return cookie(`${text}.${sign(text)}`, SIGNED_IN);
}
export const signedOutCookie = () => cookie("", 0);

/** The account this browser is signed in to, or null. */
export async function getAccount(req: NextRequest): Promise<Account | null> {
  if (!accountsOn()) return null;
  const [id, until, signature] = req.cookies.get(COOKIE)?.value.split(".") ?? [];
  if (!signature) return null;
  const right = Buffer.from(sign(`${id}.${until}`)), given = Buffer.from(signature);
  if (right.length !== given.length || !timingSafeEqual(right, given) || Number(until) < Date.now() / 1000) return null;
  return accounts().find("id", id);
}

/** The saved board's session, if it's still there. */
export async function savedBoard(account: Account): Promise<string | null> {
  return account.sessionId && (await store().load(account.sessionId)) ? account.sessionId : null;
}
