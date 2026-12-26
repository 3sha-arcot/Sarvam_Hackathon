import type { CallResult, Reply, Role } from "@/contracts/types";
import { gameResult } from "@/core/planner";
import { excuseTitle } from "@/understand/bahana";

export interface RoleOption {
  role: Role;
  label: string;
  taskHint: string;
  suggestions: string[][];
}

export const ROLES: readonly RoleOption[] = [
  {
    role: "tailor",
    label: "Tailor",
    taskHint: "Blouse stitching",
    suggestions: [
      ["Kapda nahi aaya bhaiya", "Abhi supplier se baat chal rahi hai"],
      ["Dekhte hain ji, jaldi ho jayega"],
      ["Parso tak pakka de dunga"],
    ],
  },
  {
    role: "carpenter",
    label: "Carpenter",
    taskHint: "Kitchen cabinets",
    suggestions: [
      ["Wiring hi nahi hui, main kaise lagaun?"],
      ["Haan haan, ho jayega jaldi"],
      ["Budhvaar tak pakka ho jayega"],
    ],
  },
  {
    role: "ac_mechanic",
    label: "AC mechanic",
    taskHint: "AC servicing",
    suggestions: [
      ["Part order kiya hai, aate hi lagaunga"],
      ["Kal dekhte hain, phone karta hoon"],
      ["Shanivaar tak kar dunga"],
    ],
  },
];

export const roleOption = (role: Role): RoleOption =>
  ROLES.find((r) => r.role === role) ?? ROLES[0];

export interface GameCard {
  verdict: "escaped" | "pinned_down";
  heading: string;
  hinglish: string;
  title: string;
  quote: string;
}

/** Builds the result card content from the final CallResult. Null when the outcome still needs confirmation. */
export function buildGameCard(result: CallResult): GameCard | null {
  const verdict = gameResult(result.outcome);
  if (!verdict) return null;
  const { understanding: u, outcome } = result;
  return {
    verdict,
    heading: verdict === "escaped" ? "You escaped" : "Pinned down",
    hinglish: verdict === "escaped" ? "Bach gaye" : "Pakde gaye",
    title: excuseTitle({ reply: u.reply, stuckWith: u.stuckWith, outcome }),
    quote: u.quote.trim(),
  };
}

export interface BahanaSubmission {
  words: string;
  label: Reply;
  consent: true;
}

/** Builds the POST /api/bahana body only after explicit consent and non-empty text. */
export function bahanaPayload(result: CallResult, consent: boolean): BahanaSubmission | null {
  const words = result.understanding.quote.trim();
  if (!consent || !words) return null;
  return { words, label: result.understanding.reply, consent: true };
}
