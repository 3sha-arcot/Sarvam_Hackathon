import type { Change } from "@/core/changes";

/** The sample story always starts on this Monday, whatever the real date is. */
export const STORY_START = "2026-12-28";

/** The visitor's name in the sample story. The agent says it at the start of a call. */
export const CUSTOMER = "Riya";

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
