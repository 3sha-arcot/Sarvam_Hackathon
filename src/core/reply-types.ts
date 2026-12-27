// What the board and the reply page are told about reply links.
import type { Lang } from "../contracts/extras.ts";
import type { CallResult, Task } from "../contracts/types.ts";

/** For the owner. */
export interface Replies {
  /** False where reply links aren't set up. Then nothing about them is shown. */
  enabled: boolean;
  /** Answers that wait for your yes. */
  waiting: { language: Lang | null; task: Task; result: CallResult }[];
  /** Tasks with a link that hasn't been answered yet. */
  sent: string[];
}

export interface ReplyLink { url: string; message: string }

/** For the person who was sent the link. Nothing else from the board reaches them. */
export interface ReplyPageView {
  state: "open" | "sent" | "closed" | "expired" | "stopped";
  task: string;
  question: string;
  offer?: { day: string; today: string };
  language: string;
  /** This board is a made-up story. */
  sample: boolean;
}
