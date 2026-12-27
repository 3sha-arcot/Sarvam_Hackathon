import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as callback from "@/app/api/auth/callback/route";
import * as google from "@/app/api/auth/google/route";
import * as signout from "@/app/api/auth/signout/route";
import * as account from "@/app/api/account/route";
import * as petRoute from "@/app/api/account/pet/route";
import * as sessionRoute from "@/app/api/session/route";
import * as stateRoute from "@/app/api/state/route";
import { mergePets, type PetCopy } from "@/core/pet-copy";
import type { AppState } from "@/contracts/types";
import { accountCookie, accounts, getAccount } from "./accounts";
import { store } from "./store";
import { visitor } from "./testing";

beforeEach(() => { vi.stubEnv("ACCOUNTS", "1"); });
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

/** A browser with a cookie jar, which signs in the way a real one would. */
function browser() {
  const jar = new Map<string, string>();
  const keep = (res: Response) => {
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      if (/Max-Age=0\b/.test(line)) jar.delete(pair.slice(0, at)); else jar.set(pair.slice(0, at), pair.slice(at + 1));
    }
    return res;
  };
  const req = (path: string, method = "GET", body?: unknown) => new NextRequest(`http://localhost/api/${path}`, {
    method, headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  return {
    jar, req,
    async signIn() {
      const to = keep(google.GET(req("auth/google")));
      const code = new URL(to.headers.get("location")!).searchParams.get("code")!;
      return keep(await callback.GET(req(`auth/callback?code=${code}`)));
    },
    signOut: async () => keep(await signout.POST(req("auth/signout", "POST", {}))),
    start: async (body: object) => keep(await sessionRoute.POST(req("session", "POST", body))),
    state: async () => { const res = await stateRoute.GET(req("state")); return { status: res.status, body: await res.json() as AppState }; },
    me: async () => (await (await account.GET(req("account"))).json()) as { enabled: boolean; user: { name: string; pet: PetCopy | null } | null },
    remove: async () => keep(await account.DELETE(req("account", "DELETE", {}))),
    savePet: async (base: number, pet: PetCopy) => (await (await petRoute.PUT(req("account/pet", "PUT", { base, pet }))).json()) as { saved: boolean; pet: PetCopy },
  };
}
const promise = { title: "Blouse", contactName: "Tailor", words: "Kal pakka", saidOn: "2026-12-20", due: null, day: { word: null, inDays: null, dayOfMonth: null, tense: "unclear" as const } };
const pet = (edit: Partial<PetCopy> = {}): PetCopy => ({
  at: 1, name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet",
  sound: true, roam: true, reminders: [], onTime: 0, ...edit,
});
const clear = async () => { const found = await accounts().find("signInId", "dev"); if (found) await accounts().remove(found.id); };
beforeEach(clear);

test("signing in keeps your board, and it is there on another device", async () => {
  const phone = browser();
  await phone.signIn();
  expect((await phone.me()).user?.name).toBe("Dev");
  const board = (await phone.state()).body;
  expect(board.kind).toBe("own");
  const { addTask } = await import("./apply");
  await addTask(phone.jar.get("kal_pakka")!, { ...promise, saidOn: board.today });

  const laptop = browser();
  await laptop.signIn();
  expect((await laptop.state()).body.tasks.map((t) => t.title)).toEqual(["Blouse"]);
});

test("your own board comes with you when you sign in, and the sample story doesn't", async () => {
  const mine = browser();
  await mine.start({ kind: "own" });
  const before = mine.jar.get("kal_pakka");
  await mine.signIn();
  expect(mine.jar.get("kal_pakka")).toBe(before);
  await clear();

  const sample = browser();
  await sample.start({ kind: "story" });
  const story = sample.jar.get("kal_pakka");
  await sample.signIn();
  expect(sample.jar.get("kal_pakka")).not.toBe(story);
  expect((await sample.state()).body.tasks).toHaveLength(0);
});

test("a saved board outlives the two days, and playing the story doesn't delete it", async () => {
  const me = browser();
  await me.signIn();
  const mine = me.jar.get("kal_pakka")!;
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 3 * 24 * 3600_000 });
  expect((await me.start({ kind: "story" })).status).toBe(200); // this clears old boards
  expect(await store().load(mine)).not.toBeNull();
  await me.start({ kind: "own" });
  expect(me.jar.get("kal_pakka")).toBe(mine);
});

test("with the board's cookie gone, a signed-in browser still finds its board", async () => {
  const me = browser();
  await me.signIn();
  me.jar.delete("kal_pakka");
  expect((await me.state()).body.kind).toBe("own");
});

test("a reminder keeps the question it's about on another device", async () => {
  const phone = browser(), laptop = browser();
  await phone.signIn();
  const reminder = { id: "a", text: "jawab", from: 1, due: 2, taskId: "5e0a4e1c-6f0f-4d0e-9a53-0b7f3a1c2d11" };
  expect((await phone.savePet(0, pet({ at: 2, reminders: [reminder] }))).saved).toBe(true);
  await laptop.signIn();
  expect((await laptop.me()).user?.pet?.reminders).toEqual([reminder]);
});

test("signing out forgets you, and deleting the account removes the board", async () => {
  const me = browser();
  await me.signIn();
  const mine = me.jar.get("kal_pakka")!;
  await me.signOut();
  expect((await me.me()).user).toBeNull();
  expect((await me.state()).status).toBe(401);

  await me.signIn();
  await me.remove();
  expect(await store().load(mine)).toBeNull();
  expect(await accounts().find("signInId", "dev")).toBeNull();
});

test("a changed or expired cookie signs nobody in", async () => {
  const me = browser();
  await me.signIn();
  const id = (await accounts().find("signInId", "dev"))!.id;
  const read = (cookie: string) => getAccount(new NextRequest("http://localhost/", { headers: { cookie } }));
  const good = accountCookie(id).split(";")[0];
  expect((await read(good))?.id).toBe(id);
  expect(await read(good.slice(0, -2) + (good.endsWith("AA") ? "BB" : "AA"))).toBeNull();
  expect(await read(good.replace(id, crypto.randomUUID()))).toBeNull();
  expect(await read(accountCookie(id, 0).split(";")[0])).toBeNull();
});

test("without the switch there is no sign-in at all", async () => {
  const me = browser();
  await me.signIn();
  vi.stubEnv("ACCOUNTS", "");
  expect(await me.me()).toEqual({ enabled: false, user: null });
});

test("a sign-in code asked for by another browser is refused", async () => {
  const thief = browser();
  const res = await callback.GET(thief.req("auth/callback?code=dev")); // no verifier cookie
  expect(res.headers.get("location")).toContain("signin=failed");
  expect(res.headers.getSetCookie().join()).not.toContain("kp_account");
});

test("an older copy of the pet never overwrites a newer one", async () => {
  const me = browser();
  await me.signIn();
  expect((await me.savePet(0, pet({ at: 100, name: "Chutki" }))).saved).toBe(true);
  const stale = await me.savePet(0, pet({ at: 200, name: "Old" }));
  expect(stale).toMatchObject({ saved: false, pet: { name: "Chutki" } });
  expect((await me.savePet(100, pet({ at: 300, name: "Bittu" }))).saved).toBe(true);
  expect((await me.me()).user?.pet?.name).toBe("Bittu");
});

test("what happens to Pakku when a browser meets an account", () => {
  const ring = (id: string) => ({ id, text: id, from: 0, due: 1 });
  const fresh = pet({ at: 0 }), mine = pet({ at: 5, name: "Here", reminders: [ring("a")] });
  const theirs = pet({ at: 9, name: "There", reminders: [ring("b")] });
  // A new account takes what the visitor already had.
  expect(mergePets(mine, null, null, "me", fresh)).toEqual({ pet: mine, push: true });
  // A returning user on a new device keeps the account's pet, plus the new reminder.
  const merged = mergePets(mine, null, theirs, "me", fresh);
  expect(merged.push).toBe(true);
  expect(merged.pet.name).toBe("There");
  expect(merged.pet.reminders.map((r) => r.id)).toEqual(["b", "a"]);
  // The same person again: the newer copy wins.
  expect(mergePets(mine, "me", theirs, "me", fresh)).toEqual({ pet: theirs, push: false });
  expect(mergePets(pet({ at: 10 }), "me", theirs, "me", fresh).push).toBe(true);
  // Somebody else's pet never moves into your account.
  expect(mergePets(mine, "them", null, "me", fresh)).toEqual({ pet: fresh, push: true });
  expect(mergePets(mine, "them", theirs, "me", fresh)).toEqual({ pet: theirs, push: false });
});

test("visitors without accounts are unchanged", async () => {
  const someone = await visitor();
  await someone.start();
  expect((await someone.now()).kind).toBe("story");
});
