// The hosted teammate: what it may call, and the only shape it may answer in. `npm run teammate:setup` sends this to Sarvam.
// The three functions run on our own server, for the board of the visitor who asked. There is no function that changes anything.
const text = { type: "string" } as const;
const list = (items: object, maxItems: number) => ({ type: "array", items, maxItems }) as const;
const form = (properties: Record<string, object>) =>
  ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false }) as const;
const aTask = form({ taskRef: { type: "string", description: "The taskRef from read_today_snapshot" } });

export const NAME = "Kal Pakka Resolution Assistant";
export const FUNCTIONS = [
  { name: "read_today_snapshot", description: "Reads the open tasks and what may be done with each one today. Read only.", parameters: form({}) },
  { name: "read_task_evidence", description: "Reads the exact words that were said about one task. Read only.", parameters: aTask },
  { name: "read_blocker_impact", description: "Reads how many tasks wait for one task, and why. Read only.", parameters: aTask },
];
export const PLAN_FORM = form({
  asOf: { type: "string", description: "The asOf day from read_today_snapshot" },
  topActions: list(form({ taskRef: text, action: { type: "string", description: "The task's allowedAction" }, reason: text, evidenceRefs: list(text, 8) }), 5),
  drafts: list(form({ taskRef: text, kind: { type: "string", enum: ["answer", "handover", "follow_up"] }, text, evidenceRefs: list(text, 8) }), 5),
  questions: list(text, 5),
  limitations: list(text, 5),
});
/** For the scheduled demo. It has made-up data only, because a visitor's board is gone after two days. */
export const SCHEDULED = `This is a scheduled run on made-up sample data, so don't call any function. Use only this snapshot and send back the plan.
{"asOf":"2026-12-30","tasks":[
{"taskRef":"cabinets","title":"Kitchen cabinets","doneBy":"Carpenter","due":null,"waitsFor":"wiring","allowedAction":"wait_for_blocker"},
{"taskRef":"wiring","title":"Wiring","doneBy":"Electrician","due":null,"waitsFor":"switches","allowedAction":"wait_for_blocker"},
{"taskRef":"switches","title":"Switch positions","doneBy":"the owner","due":null,"waitsFor":null,"question":"Switch kahan lagane hain?","allowedAction":"prepare_owner_answer"}]}`;
