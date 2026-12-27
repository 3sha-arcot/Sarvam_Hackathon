// What the board and the reply page are told about reply links.
import type { Lang } from "../contracts/extras.ts";
import type { CallResult, Task } from "../contracts/types.ts";

/** What they said they still need when they picked a day: your answer, someone else's work, or material. */
export const NEEDS = ["you", "other", "goods"] as const;
export type Needs = (typeof NEEDS)[number];
/** Their words are only shown to you. They never add a task or contact anyone. */
export interface Need { needs: Needs; note: string | null }

/** For the owner. */
export interface Replies {
  /** False where reply links aren't set up. Then nothing about them is shown. */
  enabled: boolean;
  /** Answers that wait for your yes. */
  waiting: { language: Lang | null; task: Task; result: CallResult; need: Need | null }[];
  /** Days you accepted, where they may still be waiting for something. */
  needs: (Need & { callId: string; task: Task })[];
  /** Tasks with a link that hasn't been answered yet. */
  sent: string[];
}

export interface ReplyLink {
  url: string; message: string; language: string;
  /** Work that starts after this. Only its title, and it goes in the message only if you say so. */
  next: string | null;
}

/** For the person who was sent the link. Nothing else from the board reaches them. */
export interface ReplyPageView {
  state: "open" | "sent" | "closed" | "expired" | "stopped";
  task: string;
  question: string;
  /** Set while it can still be answered. Days are picked from here on. */
  today?: string;
  offer?: { day: string; today: string };
  language: string;
  /** This board is a made-up story. */
  sample: boolean;
}
