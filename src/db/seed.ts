import type { Role } from "@/contracts/types";
import type { Change } from "@/core/changes";

/** The sample story always starts on this Monday, whatever the real date is. */
export const STORY_START = "2026-12-28";

/** The visitor's name in the sample story. The agent says it at the start of a call. */
export const CUSTOMER = "Riya";

const roles: Record<Role, [string, string]> = {
  tailor: ["Tailor", "Blouse stitching"],
  carpenter: ["Carpenter", "Bookshelf fitting"],
  ac_mechanic: ["AC mechanic", "AC repair"],
};

export function gameTask(role: Role, newId: () => string): Change[] {
  const [name, title] = roles[role];
  const contactId = newId();
  return [
    { do: "add_contact", contact: { id: contactId, name, doNotCall: false } },
    { do: "add_task", task: {
      id: newId(), title, owner: "contact", contactId, contactName: name,
      status: "open", due: null, calls: 0, lastCall: null, nudgeOk: false,
      blockedBy: null, question: null, answer: null,
    } },
  ];
}

/** Step 1 of "Kitchen kab banega?" in PLAN.md. Made-up sample data. */
export function kitchenStory(newId: () => string): Change[] {
  const [contactId, taskId] = [newId(), newId()];
  return [
    { do: "add_contact", contact: { id: contactId, name: "Carpenter", doNotCall: false } },
    {
      do: "add_task",
      task: {
        id: taskId, title: "Kitchen cabinets", owner: "contact", contactId, contactName: "Carpenter",
        status: "open", due: "2026-12-30", calls: 0, lastCall: null, nudgeOk: false, blockedBy: null,
        question: null, answer: null,
      },
    },
    {
      do: "add_promise",
      promise: {
        id: newId(), taskId, words: "Cabinet budhvaar tak pakka", saidOn: STORY_START,
        due: "2026-12-30", kept: null,
      },
    },
  ];
}
