import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { visitor } from "./testing";
import { changeRoom, enter, startRoom } from "./rooms";
import { getSnapshot } from "./state";
import { store } from "./store";

beforeEach(() => { vi.stubEnv("SARVAM_FAKE","1"); vi.stubEnv("SARVAM_OFF",""); });
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

async function setup() {
  const user = await visitor();
  const task = (await user.now()).tasks[0];
  const owner = async () => user.id;
  const token = await startRoom(user.id, task.id, "en-IN");
  const host = () => enter(token, undefined, owner);
  const link = (await host()).view().links[1].split("/").pop()!;
  const guest = (cookie?: string) => enter(link, cookie, owner);
  const join = async () => String(await changeRoom(await guest(), "", { action: "join", lang: "hi-IN", version: 1 }));
  return { user, task, token, host, guest, join };
}

test("joining is voluntary, locks the seat and consumes exactly one contact", async () => {
  const { user, task, token, guest, join } = await setup();
  expect((await guest()).view()).toMatchObject({ links: [], lines: [] });
  expect((await user.now()).tasks[0].calls).toBe(0);
  await expect(enter(token, undefined, async () => "other")).rejects.toMatchObject({status:403});
  const results = await Promise.allSettled([join(), join()]);
  expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
  expect((await user.now()).tasks[0].calls).toBe(1);
  await expect(guest()).rejects.toMatchObject({status:403});
  await expect(startRoom(user.id,task.id,"en-IN")).rejects.toMatchObject({status:409});
});

test("an opt-out overrides a stale turn and stops the same contact across tasks", async () => {
  const { user, guest, join, task } = await setup();
  await store().apply(user.id,[{do:"add_task",task:{...task,id:crypto.randomUUID(),title:"Door"}}]);
  const cookie = await join();
  await changeRoom(await guest(cookie),"",{action:"say",version:1,text:"Don't call me again"});
  const s = await getSnapshot(user.id);
  expect(s.contacts[0].doNotCall).toBe(true);
  expect(s.tasks.map(t => t.status)).toEqual(["stopped","stopped"]);
});

test("a guest cannot approve a sheet and expired links stop working", async () => {
  const { guest, join } = await setup();
  const cookie = await join();
  await expect(changeRoom(await guest(cookie),"",{action:"confirm",version:2})).rejects.toMatchObject({status:409});
  vi.useFakeTimers();
  vi.setSystemTime(Date.now()+3601000);
  await expect(guest(cookie)).rejects.toMatchObject({status:410});
});

test("the room switch prevents reading an existing invitation", async () => {
  const { guest } = await setup();
  vi.stubEnv("SARVAM_OFF","room");
  await expect(guest()).rejects.toMatchObject({status:503});
});

test("two guests settle a chain and only the host can commit the complete Patra", async () => {
  const user = await visitor();
  const task = (await user.now()).tasks[0];
  const contact = crypto.randomUUID(), wiring = crypto.randomUUID(), decision = crypto.randomUUID();
  await store().apply(user.id, [
    { do: "add_contact", contact: { id: contact, name: "Electrician", doNotCall: false } },
    { do: "add_task", task: { ...task, id: decision, title: "Switches", owner: "you", contactId: null,
      contactName: null, question: "Where do the switches go?", due: null } },
    { do: "add_task", task: { ...task, id: wiring, title: "Wiring", contactId: contact,
      contactName: "Electrician", due: null, blockedBy: decision } },
    { do: "set_task", id: task.id, set: { blockedBy: wiring } },
  ]);
  const token = await startRoom(user.id, task.id, "en-IN");
  const host = () => enter(token, undefined, async () => user.id);
  const links = (await host()).view().links;
  async function seat(i: number) {
    const visit = (cookie?: string) => enter(links[i].split("/").pop()!, cookie, async () => "");
    const initial = await visit();
    const cookie = await changeRoom(initial, "", { action: "join", version: initial.item.version, lang: i === 1 ? "hi-IN" : "ta-IN" });
    return () => visit(String(cookie));
  }
  const carpenter = await seat(1), electrician = await seat(2);
  const say = async (who: typeof host, text: string, due?: string) => {
    const a = await who();
    await changeRoom(a, "", { action: "say", text, due, version: a.item.version });
  };
  await expect(say(electrician,"Out of turn")).rejects.toMatchObject({status:409});
  await changeRoom(await carpenter(), "", { action: "say", version: 2, cursor: 0, text: "Wiring nahi hui" });
  await expect(changeRoom(await electrician(), "", { action: "say", version: 2, cursor: 0, text: "Old turn" }))
    .rejects.toMatchObject({status:409});
  await say(electrician, "Where do the switches go?");
  await say(host, "Next to the fridge");
  await say(electrician, "January 2", "2027-01-02");
  await expect(say(carpenter, "January 1", "2027-01-01")).rejects.toMatchObject({status:422});
  await say(carpenter, "January 3", "2027-01-03");
  const sheet = await host();
  expect(sheet.r.phase).toBe("review");
  expect((await user.now()).tasks[0].due).toBe(task.due);
  await expect(changeRoom(await carpenter(), "", { action: "confirm", version: sheet.item.version })).rejects.toMatchObject({status:409});
  await changeRoom(sheet, "", { action: "confirm", version: sheet.item.version });
  const state = await user.now();
  expect(state.tasks.map(t => t.due)).toEqual(["2027-01-03", null, "2027-01-02"]);
  expect(state.tasks[1].status).toBe("done");
  expect(state.tasks[2].answer).toBe("Next to the fridge");
  expect(state.promises.slice(-2).map(p => p.words)).toEqual(["January 2","January 3"]);
});
