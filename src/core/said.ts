import type { TaskEvent } from "../contracts/extras.ts";

/** Whose words a quote is. `actor` is who changed the board: you save a promise, but the words in it are theirs. */
export const saidBy = (e: Pick<TaskEvent, "type">): "you" | "them" => (e.type === "answer_approved" ? "you" : "them");
