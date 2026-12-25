import "server-only";
import type { AppState, Task } from "@/contracts/types";
import { toAppState, type Snapshot } from "@/core/changes";
import { UserError } from "./errors";
import { store } from "./store";

export async function getSnapshot(sessionId: string): Promise<Snapshot> {
  const found = await store().load(sessionId);
  if (!found) throw new UserError(401, "Please start the story first.");
  return found;
}

export const getState = async (sessionId: string): Promise<AppState> =>
  toAppState(await getSnapshot(sessionId));

/** Finds a task in this visitor's own data, so nobody can reach another visitor's. */
export function findTask(s: Snapshot, taskId: string): Task {
  const task = s.tasks.find((t) => t.id === taskId);
  if (!task) throw new UserError(404, "We couldn't find that task.");
  return task;
}
